---
description: Finalize user-facing translations for changed code
argument-hint: "[changes|staged|all|path-or-feature]"
---
Load and follow the project `translate` skill. Audit and finalize localization for `${1:-changes}`. Do not stop after identifying strings: organize the Paraglide messages, translate every configured UI locale, replace temporary hardcoded platform copy, verify completeness, and run the required checks. Do not stage, commit, reset, clean, or touch database migrations.
