# Native entry gate triage — reproduced environment-cardinality rejection

## Decision / authorization boundary

**The exact environment-cardinality predicate fails in the authorized pure import-only comparison: expected 10 keys, observed 11, with sole unexpected name `__CF_USER_TEXT_ENCODING`.** No expected key is missing and all ten expected values match. This is a reproduced individual gate failure, not a successful smoke, a retry, or a recovered original exception.

The sole original smoke invocation remains **FAIL**, exit **1**, duration **2.176916625 seconds**. Its authorization/release remains **SPENT**, including though no consumed receipt exists. No release was created/freshened, smoke called, native/browser process launched, runtime or Playwright SDK imported, or full/E2E work performed during this triage.

Only this new report was written. The old candidate, release, execution evidence, pins and prior report were not edited. The Root auth/browser was not contacted or interfered with; the supplied 1c archive actor's sole ownership was respected, not independently audited.

## Read-only comparisons against the original invocation

Inspected the retained launch helper `.dev/native-diagnostic-execution-c594-once.py`, actual `native-smoke.mjs`, retained release, manifest and `execution-evidence/result.json` under `.dev/full-unit-native-fallback-c5943d44-6a3e-4321-9f8e-47ac7e3495aa/`. The helper was read and statically parsed, **not run again**.

| Predicate / observation | Result |
| --- | --- |
| Release has exactly the strict six required fields | true |
| Identity matches caller and manifest | true |
| Native authorization is exactly boolean true | true |
| Full-suite authorization is exactly boolean false | true |
| Entry hash equals release binding and authorized SHA-256 | true |
| Manifest hash equals release binding and authorized SHA-256 | true |
| Manifest's entry pin equals the release entry binding | true |
| Release timestamp parses | true |
| Release age at original launcher start | **1.447 ms** |
| Release age at original launcher end | **2178.467 ms** |
| Fresh, nonfuture throughout original recorded interval | true |
| Original fixed output / exit | FAIL / 1 |
| Original invocation count recorded | 1 |

Entry SHA-256: `a394dbef4dcd283a180309fe3d4846ebff69a335e572ebfae91d2193e332ce8a`.
Manifest SHA-256: `1596ff502fc0775fda0567c42814622b2d32f87cdd35b7e223ce416fc18ae561`.

Original interval: **2026-10-18T16:29:53.167728Z–16:29:55.344748Z**. The freshness comparison uses that original interval, **not current expiry**. It assumes the ordinary wall-clock interpretation of the retained timestamps; it does not reconstruct every internal Date.now call. Original external verification already recorded 270/270, old 260/260 and original 250/250 matching both before and after. The original 2.177-second duration is compatible with pin hashing but is not proof that the entry's `verifyPins()` completed.

### Node and argv boundary

The helper contains one Popen call. Its static argument construction uses an empty inherited environment, `/usr/bin/env -i`, the ten explicit caller keys, the pinned installed Node, the absolute existing tsx loader with `--import`, the exact smoke entry and the release-file flag/path. The expected Node-level argv has **four entries**, the release flag in the required position, and the exact entry as main. This shape satisfies the static entry-dispatch conditions. No raw argv was printed.

There is **no retained original runtime argv snapshot**; these are conclusions from the actual helper's construction, not a claim that original process.argv was observed. The pure comparison below independently confirmed the pinned Node executable path and exact v24.22.0 version. It deliberately uses `-e`, so it does not reproduce main-entry argv or invoke dispatch.

## Authorized pure import-only comparison

Exactly one additional **inspection-only Node process** was run, not another smoke invocation. It used the same installed Node, existing absolute tsx loader and exact ten-key `/usr/bin/env -i` dictionary as the retained helper. Its `-e` program imported only the side-effect-free smoke entry and called **only `launcherEnvironment()`**, then compared it to `process.env`. It never called `smoke()`, `verifyPins()`, main dispatch, runtime, SDK or native launch. Entry main condition was confirmed false. Exit **0**, stderr empty.

Only key counts, unexpected/missing key names and boolean value/path/version checks were emitted; no environment values, raw errors, argv or capabilities were printed.

| Pure observation | Result |
| --- | --- |
| Expected environment own-key count | **10** |
| Actual process.env own-key count | **11** |
| Unexpected names | **`__CF_USER_TEXT_ENCODING`** |
| Missing names | none |
| Every expected environment value matches | true |
| Node executable path matches the reviewed caller | true |
| Node version matches v24.22.0 | true |
| Entry main condition false | true |

The caller's guard is the OR of an own-key-count inequality and any expected-value mismatch. Here the **first operand is true (11 != 10)**, while the value-match check passes. Consequently this observed environment would reject at the caller's exact-environment gate before the exclusive consumed receipt. The ten-key caller function remains normative; the earlier parenthetical eleven-key count was not used to supply an extra key.

The helper does not supply the unexpected name. It therefore appears between the explicit launcher dictionary and the observed Node process environment, rather than being an authorized supplied key. Read the actual tsx loader entry and searched **42** installed tsx `.mjs`/`.cjs` source files for that literal: **zero matches**. This limited static search does **not** prove tsx cannot cause an indirect mutation or establish which platform/library layer introduces it. No key value was inspected or reported, no environment normalization was attempted, and no alternate-loader/native trial was run. Attribution to a specific macOS/Node/loader mechanism remains **unproved**.

## Diagnosis and remaining uncertainty

**Sanitized category:** exact-launcher-environment cardinality mismatch.
**Reproduced phase:** immediately before receipt creation, after the caller's pin/release checks in its source ordering.
**Unexpected key name:** `__CF_USER_TEXT_ENCODING`.
**Errno:** not applicable to the reproduced boolean predicate; no original errno retained.

Confidence is **high that the exact environment guard rejects in this pure comparison**, and **strong but not conclusive that this explains the original pre-receipt failure**. Supporting facts are the same explicit launcher/environment/loader/Node, valid retained release, preserved hashes, fixed original FAIL and absent receipt/startup evidence. Limitation: the original outer entry catch swallowed the exception, and original process.env/argv/checkpoint records were not retained. The comparison is after a side-effect-free import in `-e`, rather than at the original main entry after hashing. It cannot exclude an earlier independent original check failure or a different original environment at that instant. Timing is not promoted to proof.

This diagnosis concerns only the c594 pre-entry failure. It does **not** explain the original lost first native failure, establish a native TMP/dependency defect, or convert either result to PASS. There is still no new browser PID, API attachment, native readiness, page completion, group-stop or native HTTP/all-socket-close evidence. No process signals/scans or browser-profile checks were needed or performed.

## Minimal NEW-candidate proposal — not implemented

The infrastructure entry currently catches every error before its post-receipt `Diagnostics` object exists and emits only fixed FAIL. Preserve that output/privacy policy, but propose a separately identified/reviewed candidate that:

1. Establishes a minimal pre-gate diagnostic sink independent of the release/receipt and SDK/runtime. Use an exclusive owner-only ignored file in a separately designated private evidence location, without overwriting old evidence or granting launch permission.
2. Records enumerated entry checkpoints and a sanitized primary failure category before the outer catch discards it: dispatch, release read/parse, pin verification, release schema/bindings/freshness, environment comparison, receipt creation. Include counts, expected-value-match booleans and bounded/validated unexpected or missing key **names only**, never environment values, raw argv or capability/log strings. Capture an allowlisted errno separately where relevant; unclassified failures remain unknown. If detailed error retention is necessary, keep it exclusively private mode 0600, not stdout/report.
3. Keeps primary entry failure separate from diagnostic-persistence/observation failure; inability to persist cannot turn failure into success. Keep terminal stdout fixed PASS/FAIL and avoid uncaught raw cause rendering.
4. Leaves all existing pin, strict six-field release, original-time freshness, exact ten-key environment, exclusive consumption and native ownership/cleanup gates unchanged. In particular, do **not** simply permit/delete the unexpected key or add it to the launch dictionary as an unreviewed repair.
5. Pure/mock-tests pre-gate failures, redaction and import-only behavior before any independent review. New sources/hashes/pins and separately authorized execution would be required for any future native attempt; no such candidate, pin generation, release or attempt was implemented here.

**Disposition:** reproduced individual gate predicate; bounded original-cause attribution. Authorization remains spent. Await separate direction; no automatic repair, new candidate implementation, retry, native/SDK launch, app/SQL/stage/build or full/E2E continuation.
