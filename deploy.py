#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "click",
# ]
# ///
"""Build and publish immutable Juno release images to GitHub Container Registry."""

from __future__ import annotations

import hashlib
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import time
from collections.abc import Iterator, Sequence
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode, urlsplit
from urllib.request import Request, urlopen

import click

ROOT = Path(__file__).resolve().parent
SEMVER_TAG_RE = re.compile(
    r"^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)"
    r"(?:-(?:0|[1-9]\d*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*))*)?$"
)
DEFAULT_WEB_IMAGE = "ghcr.io/demdis/juno-web"
DEFAULT_WORKER_IMAGE = "ghcr.io/demdis/juno-analysis-worker"
SOURCE_URL = "https://github.com/Demdis/Juno"
DEFAULT_COOLIFY_API_URL = "https://coolify.notabot.me/api/v1"
DEFAULT_COOLIFY_TOKEN_FILE = Path.home() / ".config/juno/coolify-token"
COOLIFY_MANUAL_DEPLOY_WATCH_PATH = ".coolify-manual-deploy"


@dataclass(frozen=True)
class DeployEnvironment:
    name: str
    application_uuid: str
    url: str


ENVIRONMENTS = {
    "staging": DeployEnvironment(
        "staging", "tk0o00scwokcc44o0sccokcg", "https://staging.juno.demdis.sk"
    ),
    "production": DeployEnvironment(
        "production", "xc88sks088gww0k0wg0wggkg", "https://juno.demdis.sk"
    ),
}


@dataclass(frozen=True)
class ReleaseImage:
    name: str
    repository: str
    dockerfile: Path
    sentry_source_maps: bool = False

    def ref(self, version: str) -> str:
        return f"{self.repository}:{version}"


class CoolifyDeployer:
    def __init__(self, environment: str = "staging") -> None:
        if environment == "production":
            raise click.ClickException(
                "Coolify production is retired. Use ../juno-deployment/deploy; "
                "the old production stack must remain stopped."
            )
        target = ENVIRONMENTS[environment]
        prefix = f"JUNO_{environment.upper()}"
        self.environment = environment
        self.api_url = os.getenv("COOLIFY_API_URL", DEFAULT_COOLIFY_API_URL).rstrip("/")
        self.application_uuid = os.getenv(
            f"{prefix}_COOLIFY_APPLICATION_UUID", target.application_uuid
        ).strip()
        self.ssh_host = os.getenv(f"{prefix}_SSH_HOST", "larrisa").strip()
        self.url = os.getenv(f"{prefix}_URL", target.url).rstrip("/")
        self._token: str | None = None

    def token(self) -> str:
        if self._token is not None:
            return self._token
        token = os.getenv("COOLIFY_API_TOKEN", "").strip()
        if not token:
            token_file = Path(
                os.getenv("COOLIFY_API_TOKEN_FILE", str(DEFAULT_COOLIFY_TOKEN_FILE))
            ).expanduser()
            if not token_file.is_file():
                raise click.ClickException(
                    "Coolify API token not found. Set COOLIFY_API_TOKEN or create "
                    f"{token_file} with owner-only permissions. See docs/deploy.md."
                )
            if token_file.stat().st_mode & 0o077:
                raise click.ClickException(
                    f"Refusing insecure Coolify token file {token_file}; run chmod 600 on it."
                )
            token = token_file.read_text(encoding="utf-8").strip()
        if not token:
            raise click.ClickException("Coolify API token is empty")
        self._token = token
        return token

    def api_request(
        self,
        method: str,
        path: str,
        *,
        body: dict[str, object] | None = None,
        query: dict[str, str] | None = None,
        timeout: int = 30,
    ) -> object:
        url = f"{self.api_url}/{path.lstrip('/')}"
        if query:
            url = f"{url}?{urlencode(query)}"
        request = Request(
            url,
            data=None if body is None else json.dumps(body).encode("utf-8"),
            headers={
                "Accept": "application/json",
                "Authorization": f"Bearer {self.token()}",
                **({"Content-Type": "application/json"} if body is not None else {}),
            },
            method=method,
        )
        try:
            with urlopen(request, timeout=timeout) as response:
                payload = response.read().decode("utf-8")
        except HTTPError as error:
            detail = error.read().decode("utf-8", errors="replace").strip()
            raise click.ClickException(
                f"Coolify API {method} {path} failed ({error.code}): "
                f"{detail or error.reason}"
            ) from error
        except URLError as error:
            raise click.ClickException(
                f"Could not reach Coolify API at {self.api_url}: {error.reason}"
            ) from error
        if not payload:
            return None
        try:
            return json.loads(payload)
        except json.JSONDecodeError:
            return payload

    def verify_images(self, version: str) -> None:
        publisher = Publisher(os.getenv("BUILD_PLATFORM", "linux/amd64"))
        publisher.verify_version(version, [publisher.web, publisher.worker])

    def update_version(self, version: str) -> None:
        click.echo(
            f"Updating Coolify application {self.application_uuid} to {version}..."
        )
        self.api_request(
            "PATCH",
            f"applications/{self.application_uuid}",
            body={"watch_paths": COOLIFY_MANUAL_DEPLOY_WATCH_PATH},
        )
        self.api_request(
            "PATCH",
            f"applications/{self.application_uuid}/envs",
            body={"key": "JUNO_IMAGE_TAG", "value": version, "is_literal": True},
        )
        self.api_request(
            "POST",
            f"applications/{self.application_uuid}/restart",
            query={"latest": "true"},
        )
        click.echo("Coolify redeployment queued.")

    def deployed_images(self) -> set[str]:
        result = subprocess.run(
            [
                "ssh",
                self.ssh_host,
                "docker ps --format '{{.Image}} {{.Names}}'",
            ],
            cwd=ROOT,
            check=False,
            capture_output=True,
            text=True,
            timeout=30,
        )
        if result.returncode != 0:
            raise click.ClickException(
                f"Could not inspect {self.environment} containers through {self.ssh_host}: "
                f"{(result.stderr or result.stdout).strip() or 'unknown SSH error'}"
            )
        return {
            line.split(" ", 1)[0]
            for line in result.stdout.splitlines()
            if f"-{self.application_uuid}-" in line
        }

    @staticmethod
    def expected_images(version: str) -> set[str]:
        return {
            f"{os.getenv('JUNO_WEB_IMAGE', DEFAULT_WEB_IMAGE)}:{version}",
            f"{os.getenv('JUNO_ANALYSIS_WORKER_IMAGE', DEFAULT_WORKER_IMAGE)}:{version}",
        }

    def wait_until_deployed(self, version: str, timeout: int) -> None:
        expected = self.expected_images(version)
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            running = self.deployed_images()
            if expected <= running:
                click.echo(
                    f"  ✓ {self.environment} containers use the requested images"
                )
                return
            time.sleep(5)
        running = ", ".join(sorted(self.deployed_images())) or "none"
        raise click.ClickException(
            f"Timed out waiting for Coolify to deploy {version}. Running images: {running}"
        )

    def smoke_test(self, timeout: int = 120) -> None:
        checks = [
            ("/", {200, 302, 303}),
            ("/__dev/users", {404}),
            ("/__dev/components", {404}),
            ("/__dev/sentry", {404}),
        ]
        deadline = time.monotonic() + timeout
        last_statuses: dict[str, int | str] = {}
        while time.monotonic() < deadline:
            for path, _ in checks:
                request = Request(f"{self.url}{path}", method="GET")
                try:
                    with urlopen(request, timeout=20) as response:
                        last_statuses[path] = response.status
                except HTTPError as error:
                    last_statuses[path] = error.code
                except URLError as error:
                    last_statuses[path] = str(error.reason)
            if all(last_statuses.get(path) in expected for path, expected in checks):
                for path, _ in checks:
                    click.echo(f"  ✓ {path} returned {last_statuses[path]}")
                return
            time.sleep(5)
        details = ", ".join(
            f"{path}={last_statuses.get(path, 'no response')}" for path, _ in checks
        )
        raise click.ClickException(
            f"{self.environment.capitalize()} smoke checks did not become ready "
            f"within {timeout}s: {details}"
        )

    def deploy(self, version: str, *, timeout: int, verify_images: bool = True) -> None:
        version = Publisher.validate_version(version)
        self.token()
        if verify_images:
            self.verify_images(version)
        self.update_version(version)
        self.wait_until_deployed(version, timeout)
        self.smoke_test()
        click.echo(f"\nDeployed Juno {version} to {self.url}")


class Publisher:
    def __init__(self, platform: str) -> None:
        self.platform = platform
        self.web = ReleaseImage(
            "web",
            os.getenv("JUNO_WEB_IMAGE", DEFAULT_WEB_IMAGE),
            ROOT / "docker/web/Dockerfile",
            sentry_source_maps=True,
        )
        self.worker = ReleaseImage(
            "analysis worker",
            os.getenv("JUNO_ANALYSIS_WORKER_IMAGE", DEFAULT_WORKER_IMAGE),
            ROOT / "docker/analysis-worker/Dockerfile",
        )
        self._gh_token: str | None = None
        self._gh_user: str | None = None
        self._owner_scopes: dict[str, str] = {}

    def run(
        self,
        command: Sequence[str],
        *,
        check: bool = True,
        capture: bool = False,
        input_text: str | None = None,
        timeout: int | None = None,
        env: dict[str, str] | None = None,
    ) -> subprocess.CompletedProcess[str]:
        result = subprocess.run(
            list(command),
            cwd=ROOT,
            check=False,
            capture_output=capture,
            text=True,
            input=input_text,
            timeout=timeout,
            env={**os.environ, **(env or {})},
        )
        if check and result.returncode != 0:
            detail = (result.stderr or result.stdout or "").strip()
            for key, value in (env or {}).items():
                if key.endswith("_DATABASE_URL") and value:
                    detail = detail.replace(value, "<database URL>")
                    if password := urlsplit(value).password:
                        detail = detail.replace(password, "<redacted>")
            message = f"Command failed ({result.returncode}): {' '.join(command)}"
            if detail:
                message += f"\n{detail}"
            raise click.ClickException(message)
        return result

    @staticmethod
    def validate_version(version: str) -> str:
        version = version.strip()
        if not SEMVER_TAG_RE.fullmatch(version):
            raise click.ClickException(
                "Version must be an immutable semantic Docker tag such as 0.1.0, "
                "v0.1.0, or 0.1.0-rc.1."
            )
        return version

    @staticmethod
    def parse_image(repository: str) -> tuple[str, str]:
        if not repository.startswith("ghcr.io/"):
            raise click.ClickException(f"Image must use GHCR: {repository}")
        parts = repository.removeprefix("ghcr.io/").split("/", 1)
        if len(parts) != 2 or not all(parts):
            raise click.ClickException(
                f"Image must look like ghcr.io/OWNER/PACKAGE: {repository}"
            )
        return parts[0], parts[1]

    def require_clean_checkout(self) -> str:
        status = self.run(
            ["git", "status", "--porcelain"], capture=True, timeout=15
        ).stdout.strip()
        if status:
            raise click.ClickException(
                "Refusing to publish from a dirty checkout. Commit or remove all changes first."
            )
        return self.run(
            ["git", "rev-parse", "HEAD"], capture=True, timeout=15
        ).stdout.strip()

    def gh_token(self) -> str:
        if self._gh_token is None:
            self._gh_token = self.run(
                ["gh", "auth", "token"], capture=True, timeout=15
            ).stdout.strip()
        if not self._gh_token:
            raise click.ClickException("gh auth token returned an empty token")
        return self._gh_token

    def gh_user(self) -> str:
        if self._gh_user is None:
            self._gh_user = self.run(
                ["gh", "api", "user", "--jq", ".login"],
                capture=True,
                timeout=30,
            ).stdout.strip()
        return self._gh_user or "gh"

    def gh_api(self, endpoint: str) -> subprocess.CompletedProcess[str]:
        return self.run(["gh", "api", endpoint], check=False, capture=True, timeout=30)

    def owner_scope(self, owner: str) -> str:
        if owner in self._owner_scopes:
            return self._owner_scopes[owner]
        organization = self.gh_api(f"/orgs/{owner}")
        if organization.returncode == 0:
            self._owner_scopes[owner] = "orgs"
            return "orgs"
        user = self.gh_api(f"/users/{owner}")
        if user.returncode == 0:
            self._owner_scopes[owner] = "users"
            return "users"
        detail = "; ".join(
            value
            for value in (
                (organization.stderr or organization.stdout or "").strip(),
                (user.stderr or user.stdout or "").strip(),
            )
            if value
        )
        raise click.ClickException(
            f"Could not resolve GHCR owner {owner}: {detail or 'unknown error'}"
        )

    def package_request(self, repository: str, suffix: str = "") -> dict | list | None:
        owner, package = self.parse_image(repository)
        scope = self.owner_scope(owner)
        endpoint = (
            f"/{scope}/{owner}/packages/container/{quote(package, safe='')}{suffix}"
        )
        result = self.gh_api(endpoint)
        if result.returncode == 0:
            try:
                return json.loads(result.stdout or "null")
            except json.JSONDecodeError as error:
                raise click.ClickException(
                    f"Invalid GHCR response for {repository}: {error}"
                ) from error
        detail = (result.stderr or result.stdout or "").strip()
        if "HTTP 404" in detail or "Package not found" in detail:
            return None
        raise click.ClickException(
            f"Could not inspect GHCR package {repository}: {detail or 'unknown error'}"
        )

    def tag_exists(self, image: ReleaseImage, version: str) -> bool:
        page = 1
        while True:
            payload = self.package_request(
                image.repository, f"/versions?per_page=100&page={page}"
            )
            if payload is None:
                return False
            if not isinstance(payload, list):
                raise click.ClickException(
                    f"Unexpected GHCR versions response for {image.repository}"
                )
            for item in payload:
                tags = item.get("metadata", {}).get("container", {}).get("tags", [])
                if version in tags:
                    return True
            if len(payload) < 100:
                return False
            page += 1

    def verify_private(self, image: ReleaseImage) -> None:
        payload = self.package_request(image.repository)
        if not isinstance(payload, dict):
            raise click.ClickException(
                f"GHCR package was not found after push: {image.repository}"
            )
        visibility = payload.get("visibility")
        if visibility != "private":
            raise click.ClickException(
                f"GHCR package {image.repository} is {visibility!r}, expected 'private'. "
                "Change its visibility in GitHub Packages immediately."
            )
        click.echo(f"  ✓ private package: {image.repository}")

    def authenticate(self) -> None:
        for executable in ("git", "gh", "docker"):
            if not shutil.which(executable):
                raise click.ClickException(
                    f"Required executable not found: {executable}"
                )
        self.run(
            ["gh", "auth", "status", "--hostname", "github.com"],
            capture=True,
            timeout=15,
        )
        user = self.gh_user()
        click.echo(f"GitHub authentication: {user}")
        self.run(["docker", "info"], capture=True, timeout=20)
        self.run(
            ["docker", "login", "ghcr.io", "-u", user, "--password-stdin"],
            capture=True,
            input_text=f"{self.gh_token()}\n",
            timeout=30,
        )
        click.echo("Docker and GHCR authentication: ready")

    def preflight(self, images: list[ReleaseImage], version: str) -> str:
        commit = self.require_clean_checkout()
        self.authenticate()
        for image in images:
            self.parse_image(image.repository)
            package = self.package_request(image.repository)
            if isinstance(package, dict) and package.get("visibility") != "private":
                raise click.ClickException(
                    f"Existing package {image.repository} is not private; refusing to publish."
                )
            if self.tag_exists(image, version):
                raise click.ClickException(
                    f"Immutable image tag already exists: {image.ref(version)}"
                )
        return commit

    @staticmethod
    def migration_fingerprint() -> str:
        digest = hashlib.sha256()
        for path in sorted((ROOT / "drizzle").rglob("*")):
            if path.is_file() and (
                path.suffix == ".sql" or path.name == "_journal.json"
            ):
                digest.update(path.relative_to(ROOT).as_posix().encode() + b"\0")
                digest.update(path.read_bytes() + b"\0")
        return digest.hexdigest()

    def release_policy(self) -> dict[str, str]:
        policy = json.loads((ROOT / "release-policy.json").read_text())
        allowed = {"none", "compatible", "breaks-web", "breaks-worker", "breaks-both"}
        if policy.get("migrationCompatibility") not in allowed:
            raise click.ClickException(
                "release-policy.json needs a reviewed migration compatibility"
            )
        if policy.get("migrationFingerprint") != self.migration_fingerprint():
            raise click.ClickException(
                "Migration files changed. Review release-policy.json compatibility and fingerprint "
                "before publishing (see docs/publishing.md)."
            )
        return policy

    @contextmanager
    def test_database(self) -> Iterator[dict[str, str]]:
        """Always isolate integration tests from configured development/production data."""
        container = "juno-publish-test-" + secrets.token_hex(6)
        password = secrets.token_urlsafe(24)
        with tempfile.TemporaryDirectory(prefix="juno-publish-") as directory:
            env_file = Path(directory) / "postgres.env"
            env_file.write_text("POSTGRES_PASSWORD=" + password + "\n")
            env_file.chmod(0o600)
            try:
                self.run(
                    [
                        "docker",
                        "run",
                        "--detach",
                        "--name",
                        container,
                        "--tmpfs",
                        "/var/lib/postgresql:rw,size=1g",
                        "--publish",
                        "127.0.0.1::5432",
                        "--env-file",
                        str(env_file),
                        "--env",
                        "POSTGRES_USER=juno",
                        "--env",
                        "POSTGRES_DB=postgres",
                        "postgres:18",
                        "-c",
                        "max_connections=300",
                    ],
                    capture=True,
                    timeout=300,
                )
                for attempt in range(90):
                    ready = self.run(
                        [
                            "docker",
                            "exec",
                            container,
                            "pg_isready",
                            "-h",
                            "127.0.0.1",
                            "-U",
                            "juno",
                        ],
                        capture=True,
                        check=False,
                        timeout=10,
                    )
                    if ready.returncode == 0:
                        break
                    if attempt == 89:
                        raise click.ClickException(
                            "Disposable test PostgreSQL did not become ready"
                        )
                    time.sleep(1)
                port = self.run(
                    [
                        "docker",
                        "inspect",
                        "--format",
                        '{{(index (index .NetworkSettings.Ports "5432/tcp") 0).HostPort}}',
                        container,
                    ],
                    capture=True,
                    timeout=15,
                ).stdout.strip()
                if not port.isdigit():
                    raise click.ClickException(
                        "Could not determine disposable PostgreSQL port"
                    )
                environment = {
                    "CONTROL_DATABASE_URL": f"postgres://juno:{password}@127.0.0.1:{port}/juno_control",
                    "ORGANIZATION_DATABASE_URL": f"postgres://juno:{password}@127.0.0.1:{port}/juno_organization",
                }
                for name in ("control", "organization"):
                    self.run(
                        [
                            "docker",
                            "exec",
                            container,
                            "createdb",
                            "-U",
                            "juno",
                            "juno_" + name,
                        ],
                        capture=True,
                        timeout=15,
                    )
                    self.run(
                        [
                            "pnpm",
                            "exec",
                            "drizzle-kit",
                            "migrate",
                            "--config",
                            f"drizzle.{name}.config.ts",
                        ],
                        env=environment,
                        capture=True,
                        timeout=180,
                    )
                yield environment
            finally:
                self.run(
                    ["docker", "rm", "--force", "--volumes", container],
                    capture=True,
                    check=False,
                    timeout=30,
                )

    def checks(self, images: list[ReleaseImage] | None = None) -> None:
        click.echo("\nRunning release checks...")
        self.run(
            [
                "uv",
                "run",
                "--with",
                "click",
                "python",
                "-m",
                "unittest",
                "discover",
                "-s",
                "tests/deployment",
            ]
        )
        images = images or [self.web, self.worker]
        if self.web not in images:
            self.worker_checks()
            return
        self.run(["pnpm", "i18n:compile"])
        self.run(["pnpm", "check"])
        with self.test_database() as environment:
            self.run(["pnpm", "test", "--maxWorkers", "4"], env=environment)
        if self.worker not in images:
            return
        self.worker_checks()

    def worker_checks(self) -> None:
        self.run(
            [
                "uv",
                "run",
                "--project",
                "services/analysis-worker",
                "pytest",
                "services/analysis-worker/tests",
            ]
        )
        self.run(
            [
                "uv",
                "run",
                "--project",
                "services/analysis-worker",
                "ruff",
                "check",
                "services/analysis-worker/src",
                "services/analysis-worker/tests",
            ]
        )

    def build(self, image: ReleaseImage, version: str, commit: str) -> None:
        image_ref = image.ref(version)
        policy = self.release_policy()
        command = [
            "docker",
            "buildx",
            "build",
            "--progress=plain",
            "--platform",
            self.platform,
            "--file",
            str(image.dockerfile),
            "--tag",
            image_ref,
            "--build-arg",
            f"SOURCE_COMMIT={commit}",
            "--build-arg",
            f"RELEASE_VERSION={version}",
            "--build-arg",
            f"SENTRY_UPLOAD_ENABLED={int(bool(os.getenv('SENTRY_AUTH_TOKEN', '').strip()))}",
            "--label",
            f"org.opencontainers.image.source={SOURCE_URL}",
            "--label",
            f"org.opencontainers.image.revision={commit}",
            "--label",
            f"org.opencontainers.image.version={version}",
            "--load",
        ]
        component = "web" if image == self.web else "worker"
        metadata = {
            "schemaVersion": "1",
            "component": component,
            "version": version,
            "sourceCommit": commit,
            "migrationCompatibility": policy["migrationCompatibility"],
            "migrationFingerprint": policy["migrationFingerprint"],
        }
        for key, value in metadata.items():
            command.extend(["--label", f"io.juno.release.{key}={value}"])
        for key, value in {
            "RELEASE_COMPONENT": component,
            "MIGRATION_COMPATIBILITY": policy["migrationCompatibility"],
            "MIGRATION_FINGERPRINT": policy["migrationFingerprint"],
        }.items():
            command.extend(["--build-arg", f"{key}={value}"])
        if image.sentry_source_maps:
            if os.getenv("SENTRY_AUTH_TOKEN", "").strip():
                command.extend(
                    ["--secret", "id=sentry_auth_token,env=SENTRY_AUTH_TOKEN"]
                )
                click.echo("  Sentry source-map upload: enabled")
            else:
                click.echo(
                    "  Sentry source-map upload: skipped (SENTRY_AUTH_TOKEN is unset)",
                    err=True,
                )
        command.append(".")
        click.echo(f"\nBuilding {image.name}: {image_ref}")
        self.run(command, env={"DOCKER_BUILDKIT": "1"})

    @staticmethod
    def push_digest(output: str) -> str | None:
        match = re.search(r"digest:\s*(sha256:[0-9a-f]{64})", output)
        return match.group(1) if match else None

    def remote_digest(self, image: ReleaseImage, version: str) -> str | None:
        result = self.run(
            [
                "docker",
                "buildx",
                "imagetools",
                "inspect",
                image.ref(version),
                "--format",
                "{{json .Manifest.Digest}}",
            ],
            check=False,
            capture=True,
            timeout=60,
        )
        if result.returncode != 0:
            return None
        return result.stdout.strip().strip('"') or None

    def push(self, image: ReleaseImage, version: str) -> str:
        image_ref = image.ref(version)
        if self.tag_exists(image, version):
            raise click.ClickException(
                f"Immutable tag appeared before push: {image_ref}. "
                "No image was overwritten; inspect the concurrent release."
            )
        for attempt in range(1, 4):
            result = self.run(["docker", "push", image_ref], check=False, capture=True)
            output = "\n".join(
                value for value in (result.stdout, result.stderr) if value
            )
            click.echo(output, err=result.returncode != 0)
            digest = self.push_digest(output)
            if result.returncode == 0 and digest:
                return digest
            if digest and self.remote_digest(image, version) == digest:
                click.echo(
                    f"Docker reported a push failure, but GHCR accepted {image_ref}."
                )
                return digest
            if attempt == 3:
                recovery = f"./deploy.py verify-version {version}"
                if self.tag_exists(image, version):
                    raise click.ClickException(
                        f"Push status is ambiguous for {image_ref}; the tag now exists. "
                        f"Do not republish it. Verify with: {recovery}"
                    )
                raise click.ClickException(
                    f"Failed to push {image_ref} after 3 attempts. Retry only this "
                    f"missing image with the matching --skip option."
                )
            click.echo(f"Push failed; retrying {image_ref} in 5 seconds...", err=True)
            time.sleep(5)
        raise AssertionError("unreachable")

    def verify_published(
        self, image: ReleaseImage, version: str, expected_digest: str | None = None
    ) -> None:
        for attempt in range(1, 7):
            if self.tag_exists(image, version):
                remote_digest = self.remote_digest(image, version)
                if expected_digest and remote_digest != expected_digest:
                    raise click.ClickException(
                        f"Digest mismatch for {image.ref(version)}: pushed "
                        f"{expected_digest}, registry has {remote_digest or 'no digest'}"
                    )
                self.verify_private(image)
                click.echo(
                    f"  ✓ published: {image.ref(version)}"
                    f"{f' ({remote_digest})' if remote_digest else ''}"
                )
                return
            if attempt < 6:
                time.sleep(5)
        raise click.ClickException(
            f"Push completed but GHCR tag is not visible: {image.ref(version)}"
        )

    def verify_version(self, version: str, images: list[ReleaseImage]) -> None:
        version = self.validate_version(version)
        self.authenticate()
        for image in images:
            if not self.tag_exists(image, version):
                raise click.ClickException(f"Missing image: {image.ref(version)}")
            self.verify_published(image, version)

    def publish(
        self, version: str, images: list[ReleaseImage], skip_checks: bool
    ) -> None:
        version = self.validate_version(version)
        click.echo("Juno immutable image release")
        click.echo(f"  Version:  {version}")
        click.echo(f"  Platform: {self.platform}")
        for image in images:
            click.echo(f"  {image.name}: {image.ref(version)}")

        self.release_policy()
        commit = self.preflight(images, version)
        click.echo(f"  Commit:   {commit}")
        if not skip_checks:
            self.checks(images)

        if self.require_clean_checkout() != commit:
            raise click.ClickException(
                "Source commit changed while checking; publish again"
            )
        for image in images:
            self.build(image, version, commit)
        pushed_digests: dict[str, str] = {}
        for image in images:
            click.echo(f"\nPushing {image.ref(version)}")
            pushed_digests[image.repository] = self.push(image, version)
        click.echo("\nVerifying GHCR packages...")
        for image in images:
            self.verify_published(
                image, version, expected_digest=pushed_digests[image.repository]
            )

        click.echo("\nPublished immutable release images:")
        for image in images:
            click.echo(
                f"  {image.repository}@{pushed_digests[image.repository]} ({version})"
            )


@click.group()
def cli() -> None:
    """Juno deployment utilities."""


@cli.command("publish-version")
@click.argument("version")
@click.option(
    "--platform",
    default=lambda: os.getenv("BUILD_PLATFORM", "linux/amd64"),
    show_default="BUILD_PLATFORM or linux/amd64",
    help="Target image platform.",
)
@click.option("--skip-web", is_flag=True, help="Do not publish the web image.")
@click.option(
    "--skip-worker", is_flag=True, help="Do not publish the analysis-worker image."
)
@click.option(
    "--skip-checks", is_flag=True, help="Skip pnpm and Python release checks."
)
def publish_version(
    version: str,
    platform: str,
    skip_web: bool,
    skip_worker: bool,
    skip_checks: bool,
) -> None:
    """Build and push web and analysis-worker images using immutable VERSION tags."""
    if skip_web and skip_worker:
        raise click.ClickException("Cannot skip both images")
    publisher = Publisher(platform)
    images = [
        image
        for image, skipped in (
            (publisher.web, skip_web),
            (publisher.worker, skip_worker),
        )
        if not skipped
    ]
    publisher.publish(version, images, skip_checks)


@cli.command("deploy-version")
@click.argument("version")
@click.option(
    "--env",
    "environment",
    type=click.Choice(sorted(ENVIRONMENTS)),
    default="staging",
    show_default=True,
    help="Coolify environment to deploy. Prefer `promote` for production.",
)
@click.option(
    "--timeout",
    type=click.IntRange(min=30),
    default=600,
    show_default=True,
    help="Seconds to wait for the new containers.",
)
@click.option(
    "--skip-image-verification",
    is_flag=True,
    help="Skip checking that both immutable GHCR images exist.",
)
def deploy_version(
    version: str, environment: str, timeout: int, skip_image_verification: bool
) -> None:
    """Point an environment at an existing VERSION and redeploy it through Coolify."""
    CoolifyDeployer(environment).deploy(
        version, timeout=timeout, verify_images=not skip_image_verification
    )


@cli.command("promote")
@click.argument("version")
@click.option(
    "--timeout",
    type=click.IntRange(min=30),
    default=600,
    show_default=True,
    help="Seconds to wait for the new production containers.",
)
def promote(version: str, timeout: int) -> None:
    """Deploy VERSION to production after confirming staging already runs it."""
    CoolifyDeployer("production")
    version = Publisher.validate_version(version)
    staging = CoolifyDeployer("staging")
    if not staging.expected_images(version) <= staging.deployed_images():
        raise click.ClickException(
            f"Staging is not running {version}. Release it to staging first with "
            f"`./deploy.py release-version {version}`."
        )
    click.echo(f"  ✓ staging runs {version}")
    staging.smoke_test(timeout=30)
    CoolifyDeployer("production").deploy(version, timeout=timeout)


@cli.command("release-version")
@click.argument("version")
@click.option(
    "--platform",
    default=lambda: os.getenv("BUILD_PLATFORM", "linux/amd64"),
    show_default="BUILD_PLATFORM or linux/amd64",
    help="Target image platform.",
)
@click.option(
    "--skip-checks", is_flag=True, help="Skip pnpm and Python release checks."
)
@click.option(
    "--timeout",
    type=click.IntRange(min=30),
    default=600,
    show_default=True,
    help="Seconds to wait for the new staging containers.",
)
def release_version(
    version: str, platform: str, skip_checks: bool, timeout: int
) -> None:
    """Publish immutable VERSION images, then deploy them to staging."""
    deployer = CoolifyDeployer()
    deployer.token()
    publisher = Publisher(platform)
    publisher.publish(version, [publisher.web, publisher.worker], skip_checks)
    deployer.deploy(version, timeout=timeout, verify_images=False)


@cli.command("verify-version")
@click.argument("version")
@click.option("--skip-web", is_flag=True, help="Do not verify the web image.")
@click.option(
    "--skip-worker", is_flag=True, help="Do not verify the analysis-worker image."
)
def verify_version(version: str, skip_web: bool, skip_worker: bool) -> None:
    """Verify that immutable VERSION images exist and remain private in GHCR."""
    if skip_web and skip_worker:
        raise click.ClickException("Cannot skip both images")
    publisher = Publisher(os.getenv("BUILD_PLATFORM", "linux/amd64"))
    images = [
        image
        for image, skipped in (
            (publisher.web, skip_web),
            (publisher.worker, skip_worker),
        )
        if not skipped
    ]
    publisher.verify_version(version, images)


if __name__ == "__main__":
    try:
        cli()
    except KeyboardInterrupt:
        click.echo("\nCancelled", err=True)
        sys.exit(130)
