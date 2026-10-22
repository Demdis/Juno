# Runtime warning provenance — round 6

## Disposition and evidence boundary

Documentation-only persistence of the completed read-only Explore findings alongside the
[actual round-6 runtime report](ui-runtime-verification-round6.md#runtimelogs-and-helper-failures).
No additional source inspection or runtime execution was required or performed for this checkpoint.
The source findings are read-only, not source changes or an independently repeated runtime run.
The round-6 observations and retained ignored evidence remain unchanged.

**Baseline versus regression is UNESTABLISHED. Helper attribution is NOT established.**
No finding below explains any of the three historical `null.function` SSR 500s. The absence of a
new 500 during round 6 does not diagnose the earlier failures.

## Count correctly: records, not independently typed warnings

Round 6 captured **459 runtime warning-level records/lines**. The completed classification is:

| Record class | Records | Established scope |
| --- | ---: | --- |
| `derived_inert` | 147 | Svelte-tagged records; no application frame established |
| `ownership_invalid_binding` | 6 | Svelte-tagged ownership records with the component/library frames below |
| Non-Svelte-tagged, unclassified runtime records | 306 | Not independently typed as Svelte warnings or assigned a cause |
| **Total runtime records** | **459** | **147 + 6 + 306; not 459 independently typed warnings** |

Record counts are not distinct warning-site, root-cause, affected-user or failing-test counts.
The 306 records must not be silently relabeled `derived_inert`, ownership warnings, application
warnings or harmless noise. Their warning provenance remains unclassified.

## Read-only source findings

### Ownership binding records

The ownership frames traverse `dropdown-menu-checkbox-group.svelte`, the Bits UI checkbox-group
implementation and the text-selection layer. This is a bounded frame/source association, not proof
that an application helper caused the warnings, nor a diagnosis of an application regression.
Baseline-versus-regression status remains **UNESTABLISHED**.

### Derived-inert records

No application frame was established for the `derived_inert` records. Earlier baseline tests contain
evidence of prior occurrence of this warning. That supports **prior occurrence only**: it does not
establish identical runtime behavior, frequency, triggering path or a baseline-equivalent round-6
session. Do not convert that earlier test evidence into a clean-runtime or no-regression claim.

### Helpers and historical failures

The runtime report separately records corrected verification-helper mistakes. Their presence does
not establish that helpers caused these runtime warning records. **Helper attribution NOT established.**
Neither the ownership frames, derived warning prior occurrence nor the unclassified remainder
explains the three historical `null.function` 500s; those causes remain unknown.

## Separate type-check evidence

The [current global type-check report](current-global-type-verification.md) records **0 errors /
4 baseline type-check warnings in 3 files**, with **1,245 covered inputs stable**. Those four
static/type-check warnings are a separate population from the 459 runtime records, including the
306 unclassified runtime records. The type-check baseline designation must not be transferred to
runtime warnings.

Round 6 observed **237 server events, no HTTP >=500**, zero HMR-matching runtime records and no
warn/error-level client records in its bounded capture. This is not a warning-free runtime or an
explanation of earlier SSR failures. No new application bug was reproduced in the exercised paths;
that conclusion remains bounded to those paths.

## Canonical links and limits

- [Actual round-6 methods, helper corrections, logs and restoration](ui-runtime-verification-round6.md)
- [Current global type-check evidence](current-global-type-verification.md)
- [Current implementation disposition](implementation-progress.md#latest-evidence-disposition--round-6-partial-pass-complete-checks-pending)

No source/test modification, browser, SQL, package-manager, provider call or commit accompanied this
provenance note. No new warning inspection, test result, runtime repro or root-cause resolution is
claimed. Prior reports remain historical evidence, not silently rewritten observations.
