#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "click",
# ]
# ///
"""Build and publish immutable Juno release images to GitHub Container Registry."""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import time
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import quote

import click

ROOT = Path(__file__).resolve().parent
SEMVER_TAG_RE = re.compile(
    r"^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)"
    r"(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$"
)
DEFAULT_WEB_IMAGE = "ghcr.io/demdis/juno-web"
DEFAULT_WORKER_IMAGE = "ghcr.io/demdis/juno-analysis-worker"
SOURCE_URL = "https://github.com/Demdis/Juno"


@dataclass(frozen=True)
class ReleaseImage:
    name: str
    repository: str
    dockerfile: Path
    sentry_source_maps: bool = False

    def ref(self, version: str) -> str:
        return f"{self.repository}:{version}"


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

    def checks(self) -> None:
        click.echo("\nRunning release checks...")
        self.run(["pnpm", "i18n:compile"])
        self.run(["pnpm", "check"])
        self.run(["pnpm", "test"])
        self.run(
            [
                "uv",
                "run",
                "--project",
                "services/analysis-worker",
                "ruff",
                "check",
                "services/analysis-worker/src",
            ]
        )

    def build(self, image: ReleaseImage, version: str, commit: str) -> None:
        image_ref = image.ref(version)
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

        commit = self.preflight(images, version)
        click.echo(f"  Commit:   {commit}")
        if not skip_checks:
            self.checks()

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
            click.echo(f"  {image.ref(version)}")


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
