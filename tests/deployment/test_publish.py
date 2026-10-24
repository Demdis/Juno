"""Release safety tests; no registry or production access."""

import importlib.util
import json
import subprocess
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("juno_publisher", ROOT / "deploy.py")
module = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = module
spec.loader.exec_module(module)


class PublisherTests(unittest.TestCase):
    def test_semver_rejects_ambiguous_or_mutable_tags(self):
        for value in [
            "latest",
            "1.2",
            "01.2.3",
            "1.2.3-01",
            "1.2.3-rc.01",
            "1.2.3+build",
        ]:
            with (
                self.subTest(value=value),
                self.assertRaises(module.click.ClickException),
            ):
                module.Publisher.validate_version(value)
        for value in ["0.1.0", "v1.2.3", "1.2.3-rc.1", "1.2.3-0", "1.2.3-01a"]:
            self.assertEqual(module.Publisher.validate_version(value), value)

    def test_migration_runtime_matches_application_dependencies(self):
        application = json.loads((ROOT / "package.json").read_text())["dependencies"]
        migrations = json.loads((ROOT / "docker/migrations/package.json").read_text())[
            "dependencies"
        ]
        for name, version in migrations.items():
            self.assertEqual(application[name], version, name)

    def test_retired_production_blocks_before_any_remote_access(self):
        with self.assertRaisesRegex(module.click.ClickException, "retired"):
            module.CoolifyDeployer("production")

    def test_policy_rejects_unreviewed_migration_changes(self):
        publisher = module.Publisher("linux/amd64")
        with (
            patch.object(publisher, "migration_fingerprint", return_value="different"),
            self.assertRaisesRegex(
                module.click.ClickException, "Migration files changed"
            ),
        ):
            publisher.release_policy()

    def test_worker_build_embeds_contract_and_source(self):
        publisher = module.Publisher("linux/amd64")
        with patch.object(publisher, "run") as run:
            publisher.build(publisher.worker, "1.2.3", "a" * 40)
        command = run.call_args.args[0]
        for expected in [
            "RELEASE_COMPONENT=worker",
            "SOURCE_COMMIT=" + "a" * 40,
            "io.juno.release.component=worker",
            "--load",
            "linux/amd64",
        ]:
            self.assertIn(expected, command)
        self.assertIn(
            "MIGRATION_FINGERPRINT=" + publisher.migration_fingerprint(), command
        )

    def test_worker_checks_do_not_run_web_suite(self):
        publisher = module.Publisher("linux/amd64")
        with patch.object(publisher, "run") as run:
            publisher.checks([publisher.worker])
        commands = [call.args[0] for call in run.call_args_list]
        self.assertEqual(len(commands), 3)
        self.assertTrue(all(command[0] == "uv" for command in commands))

    def test_disposable_database_overrides_configured_urls_and_cleans_up(self):
        publisher = module.Publisher("linux/amd64")

        def run(command, **_kwargs):
            return subprocess.CompletedProcess(
                command, 0, "55432" if command[1] == "inspect" else "", ""
            )

        with (
            patch.object(publisher, "run", side_effect=run) as command,
            patch.dict(
                module.os.environ,
                {"CONTROL_DATABASE_URL": "postgres://production.invalid/live"},
            ),
            self.assertRaisesRegex(RuntimeError, "failed test"),
            publisher.test_database() as environment,
        ):
            self.assertIn(
                "@127.0.0.1:55432/juno_control", environment["CONTROL_DATABASE_URL"]
            )
            self.assertIn(
                "@127.0.0.1:55432/juno_organization",
                environment["ORGANIZATION_DATABASE_URL"],
            )
            self.assertNotIn("production.invalid", environment["CONTROL_DATABASE_URL"])
            raise RuntimeError("failed test")
        self.assertEqual(
            command.call_args.args[0][:4], ["docker", "rm", "--force", "--volumes"]
        )
        migration_calls = [
            call for call in command.call_args_list if call.args[0][0] == "pnpm"
        ]
        self.assertEqual(len(migration_calls), 2)
        self.assertTrue(
            all(
                "CONTROL_DATABASE_URL" in call.kwargs["env"] for call in migration_calls
            )
        )

    def test_disposable_database_cleanup_after_setup_failure(self):
        publisher = module.Publisher("linux/amd64")

        def run(command, **_kwargs):
            if command[1] == "run":
                raise module.click.ClickException("setup failed")
            return subprocess.CompletedProcess(command, 0, "", "")

        with (
            patch.object(publisher, "run", side_effect=run) as command,
            self.assertRaisesRegex(module.click.ClickException, "setup failed"),
            publisher.test_database(),
        ):
            self.fail("fixture should not yield")
        self.assertEqual(
            command.call_args.args[0][:4], ["docker", "rm", "--force", "--volumes"]
        )

    def test_existing_tag_is_never_pushed(self):
        publisher = module.Publisher("linux/amd64")
        with (
            patch.object(publisher, "tag_exists", return_value=True),
            patch.object(publisher, "run") as run,
            self.assertRaisesRegex(module.click.ClickException, "Immutable tag"),
        ):
            publisher.push(publisher.web, "1.2.3")
        run.assert_not_called()


if __name__ == "__main__":
    unittest.main()
