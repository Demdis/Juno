# Independent review 06 — Slovak opinion terminology

## Disposition

**CODEVERIFIEDWITHRECORDEDPROCESSDEVIATIONS** — bounded terminology/catalog and managed-list/detail slice only. No concrete code defect or mock-integration gap was found. This supersedes the earlier finite incomplete disposition, without erasing its history. No production source, tests, fixtures, settings, generated files, or dependencies were manually changed by this review. The only Root write is this report; private evidence remains outside the candidate.

## Independent tests actually executed

Normal existing Vitest configuration, ordinary server project and managed Chromium client project, with the approved pinned shims, Node 24.22.0, pnpm 11.21 and offline Corepack cache. No custom loader, alternate config, installation, app server, Root compilation, populated acceptance flow, or external provider execution.

| Independent gate | Selected files | Measured result | Exit | Private raw log SHA-256 |
|---|---:|---|---:|---|
| server | 27 | 541 passed (541) | 0 | `9b0ef9eb3ff4efce6d52596197743fecb7a23ff56e7813bd789509502f59e107` |
| managed | 5 | 39 passed (39) | 0 | `aac30aa2c4856a858c57e676b5e838faca8e2911447418cf2d96db2e0b7191d2` |

The server run combines the prior 26-file selector with the existing eight-case catalog test: **541 passing tests, 27 passing files**. The managed run combines the new 12-case terminology list/detail test, the prior three managed files with 24 cases, and the existing creation-permission test with three cases: **39 passing tests, five passing files**. The creation-permission test is an independently added regression selection, not a claim that the author previously ran it in this combination. It passed without changing its mocks or fixture data.

The runtime gate exercises existing compiled message functions and locale coverage through the existing tests, not a newly invented vocabulary mock. These are fixture-based technical UI tests; they do not establish populated-report acceptance, native QA, privileged-role mutation, or live organization-data behavior. No ordinary whole-suite, build, or type gate was rerun independently.

## Settings proof correction — no production change

The original false assertion was a proof error: the actual new template has a legitimate optional leading relative-path prefix. Comparison removes only that prefix and treats legitimate path separators equivalently; it does not change locale placeholders, directories, duplicate semantics, or settings options. All six resolved paths are exactly the expected candidate domain files.

Independent byte reconstruction removes the single added JSON pattern literal, its one necessary comma, and insertion whitespace, and recovers the entire prior settings file **byte for byte**. The prior pattern strings and every other option are unchanged. Parsed comparison finds exactly one changed node: one additional pattern in the existing ordered pattern list. No settings bug was found.

## Preserved scope and preimages

- All 115 initial candidate hashes and statuses matched the author manifest. Final hashes, status bytes/path set, HEAD, branch, and index match that same initial snapshot exactly.
- The 94-entry predecessor manifest was independently parsed directly from `finish-02-invitation-auth-return.md` and matches the author's private predecessor manifest exactly. All 92 protected paths retain those hashes. The only two explicit exceptions are `project.inlang/settings.json` and the statement-list `+page.svelte`. The predecessor verification report was consulted as historical evidence; it contains no duplicate full 94-path manifest and is not misrepresented as one.
- Whole-file preimage reconstruction proves exactly eight list message-call substitutions and three terminal-status detail substitutions. All remaining bytes are unchanged, including creation guards, metadata, permission logic, remote/event behavior, selection/search/order/menu styling and data comparison behavior. Detail draft retains `organization_admin_pending_review`. List rejected uses the authorized `organization_statement_status_denied`; detail rejected uses `organization_statement_status_rejected`.
- Exactly 117 leaf-string values in 112 IDs across 12 registered Slovak catalogs change by the case-preserving opinion-stem replacement only. Other characters, keys, plural structures, placeholders, and schema remain unchanged. Root matches 116 values exactly. In `messages/conversation/admin-reports/sk.json`, `conversation_admin_analysis_results_description` intentionally excludes Root's unrelated character change. This is not a blind Root copy.
- Six focused domain catalogs contain nine IDs each, with 54 exact contextual labels, global ID uniqueness, schema/key parity and placeholder parity. The original eight Slovak labels match Root, with denied matching Root rejected. Non-Slovak labels preserve prior visible callsite wording, including the list-denied/detail-rejected distinction. No English or other non-Slovak vocabulary change is introduced. Generic feminine conversation statuses remain unchanged across all six locales.
- Organization-authored content, titles, statements, prompts, domain/DB statement enums, and all unrelated authorization, sender/recipient, privacy, repository, moderation, role, and migration boundaries remain outside the change. No helper module was added.

## Author raw-gate reconciliation and chronology

The following are **reconciled retained author executions**, not independent rerun claims. Raw output was processed privately and bound to corresponding recorded successful exits; only counts and hashes are published.

| Retained author gate | Exit | Measured evidence | Raw log SHA-256 |
|---|---:|---|---|
| unit2 | 0 | 8 catalog tests; 1 file | `99bd3fd65ed9f71cdd80e3e2848e0baae292c9c7fe16b960807012a0ea8bc30e` |
| compile | 0 | catalog/i18n compilation completion | `0ad87d09f644bf0c75bbf965d8aa0dfbf6a3f347074177626a84465167d1a296` |
| regression | 0 | 533 tests; 26 files | `e768db382f6e4d20671771c88c8fb88f63ace5338f23d788f210f2a220519602` |
| prior-browser | 0 | 24 tests; 3 managed files | `a52a9c44d620f8bb383f734d7535c70ce3d4b8e33727f7edce1ea1323f204796` |
| node-build | 0 | Node build completion | `ec068430819e856701aecdac4e8d44c8d543240424357dcd3614eacc4b0ed6aa` |
| final-owned-lint | 0 | owned source lint | `2b80e291022d765943bf42b5ad1c6c43767730047b3a85b3ee46197bfa6f7b5d` |
| final-owned-format | 0 | owned source format | `17aa973d3f004560237d9a95171210b0671deff23d61628eecf7322ff5938f20` |
| typing-final-types | 0 | 0 errors; 4 baseline warnings | `ae7bc8bf21e29241e4c52d5b9a6082ceef477f554b82ccb5c490cf9d6fabe959` |
| typing-final-focused | 0 | 20 tests; 2 files | `82a76ae3ff478307dfe34dfb15917ecb8f4ccb1915fb058ab755fa8dffd89964` |
| typing-final-whole | 0 | 1113 passing tests; 75 default skips; 139 passing files; 16 skipped files | `9a3bb9fd4741deb1cf7991406ac01ea72d8646402e55dfdf2960b329447daaff` |
| typing-final-lint | 0 | corrected new managed-test lint | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| typing-final-format | 0 | corrected new managed-test format | `17aa973d3f004560237d9a95171210b0671deff23d61628eecf7322ff5938f20` |

The final author 115-path manifest matches every current source hash. Both the earlier pre-typing final proof manifest and the typing-resume manifest differ from the final candidate in **only the new managed terminology test file**. The retained compile/build and owned-source lint/format bindings therefore remain applicable to unchanged product source; they are not falsely described as rebuilds after a product edit. The corrected test was subsequently covered by the fresh types, focused, whole-suite, lint and format records. Raw logs corroborate 20 focused cases, 1113 passing/75 skipped, and final zero errors/four warnings. Intermediate typing logs also retain one-error/four-warning states; final success does not erase them.

The typed-fixture correction has four small diff hunks, with no test-case/assertion/mock calls in the changed spans, no type suppression and no `any` cast. Independent manifest reconciliation confirms no other file changed at that stage. The initial two new-fixture typing errors are retained as resolved historical failures, not reclassified as baseline or omitted.

The initial ambiguous mapping attempt stopped and all 94 paths were restored. The parent subsequently authorized the ninth domain key to preserve non-Slovak list/detail wording and the Root adaptation. The historical stop report still matches its recorded hash; its blocked state is historical, not the final disposition.

Whitespace records are retained with exits **0, 1, 1**, zero diagnostic-output bytes and passing recorded semantics. Exit 1 for the new-file no-index comparisons denotes file differences, not whitespace diagnostics; it is not silently relabeled exit 0. Their final manifest binding and the corrected-fixture whitespace result are preserved.

## Preservation and limits

Candidate HEAD: `b865449219fe04c546650c62bf36c90fb40041e2`; branch: `finish/ticket-01-access-guard`.

| Binding | Before SHA-256 | After SHA-256 | Equal |
|---|---|---|---|
| index_sha256 | `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758` | `84c332a8f8208350d45d781e573ae3cf6165039435378dc67cc4f948a642d758` | true |
| status_sha256 | `c2fd8b68d0faec4547a1ae035f73b5822b260a1c5f684116ef61c5198f3c5dd9` | `c2fd8b68d0faec4547a1ae035f73b5822b260a1c5f684116ef61c5198f3c5dd9` | true |

Root tracked source path/hash map and index are unchanged across this continuation. Root index SHA-256: `8cd4295e64e1616d2aa3704b489072c53fa8dc671bb7f86775b69f654f8ee9a6`. Runtime PID availability: **true**; port availability: **false**. These are availability observations only, not retrospective runtime-byte or saved-session identity proofs. No runtime control or authenticated HTTP request was performed. Parent documentation edits, including remaining-work planning, are not treated as source mutation.

Saved-auth/browser byte equality was previously **not established** and remains unproved; no state files were inspected and no saved-state operation occurred. Generated/ignored framework, Vitest and Paraglide cache effects are expected test behavior, not manual generated-source edits. The final 115-path status set proves no extra review helper/capture artifact entered the candidate. No unrelated cleanup was performed.

No populated READY-report/data acceptance for tickets 06–11, native QA, or live invitation SSR/cookie/mail acceptance is claimed. This is not full ticket-06 completion, delivery acceptance, or release approval.

## Privacy/process deviations — OPEN

All previously recorded deviations remain OPEN, including research diagnostic-output exceptions; no values are repeated and no clean-release/privacy-clean claim is made. This review also records two narrow process exceptions from its initial segment: an initial shell operation emitted a technical private-directory path before complete stream redirection, and attempted reads of not-yet-created sanitized artifacts exposed filesystem-error text. These are retained as process deviations, not erased by passing code tests. Subsequent command streams were redirected before execution; source/config/docs/tests/captures were processed privately. No raw source, test, document or capture excerpts, identities, addresses, credentials, cookies, authentication values or environment values are included in this report.

## Evidence bindings

Private review evidence directory: `/tmp/juno-06-review.gZy98Gi9`.
Author retained evidence directory: `/tmp/juno06-work.lruGpXrj`.
Original inventory: `/tmp/juno-06-private.jvpBTuCx/inventory.json`.

| Evidence technical path | SHA-256 |
|---|---|
| `/tmp/juno-06-review.gZy98Gi9/before.json` | `97b7eacdc9a24fb956b6666d9f70665fb788b0d75df8ef37d98ace505f385ad2` |
| `/tmp/juno-06-review.gZy98Gi9/after.json` | `97b7eacdc9a24fb956b6666d9f70665fb788b0d75df8ef37d98ace505f385ad2` |
| `/tmp/juno-06-review.gZy98Gi9/independent-results.json` | `591013c938707415c574061b33f9e52e62687101615b4548a0bf6b026c25d69c` |
| `/tmp/juno-06-review.gZy98Gi9/reconciliation.json` | `53819f9e6e62c806597657d91c72719ff0c6d9f5ed679dd99bf127e51701277f` |
| `/tmp/juno-06-review.gZy98Gi9/proofs.json` | `f820d808ef675e96d9091a9dc007f3bc358af6f087efecd190383a3a81fce799` |
| `/tmp/juno-06-review.gZy98Gi9/build-binding.json` | `8c8a87890b6e9a8a26fd022203ddd05a4680f691aca28c4836e9fde6860a5a72` |
| `/tmp/juno-06-review.gZy98Gi9/final-equality.json` | `19b1e8e8d13ec3f8aa1e73c3665566d6e74048207e283d0ee7de17a41bcb2867` |
| `/tmp/juno06-work.lruGpXrj/typing-final-proof.json` | `918e0880a885d46226dcc9174b34be68f54c5bbd9adb8f3b66b6984aeb78f63a` |
| `/tmp/juno06-work.lruGpXrj/typing-before-manifest.json` | `afff30e95b68813053c6c11df65219925573d9ebb6f7f13b0905f845d42a41a6` |
| `/tmp/juno06-work.lruGpXrj/final-proof.json` | `1b8c5218fb6d99a4273aa8435344ce72e2edb208e8df971e06f8fa4197e11166` |
| `/tmp/juno06-work.lruGpXrj/before-typing-test.ts` | `f8cfeaadfde15aa5455435e137c01d168d4978de6a782e7cd20a21d1c994345a` |
| `/tmp/juno06-work.lruGpXrj/historical-stop-report.md` | `b517cf2c988a9c4af47f1ef06cd74e170c4c0bc02d3eace8240b464d1aea31e5` |
| `docs/reviews/2026-10-17/working/finish-02-invitation-auth-return.md` | `54df6b8de151a7637883e95b80089ab90bd2442de5160ee025cd54327e544548` |
| `docs/reviews/2026-10-17/working/verify-02-invitation-auth-return.md` | `914de274fb4a28fdcad8e0300ecd6afb91f37301c2b2c1223b833fc8511fb59a` |

### Fifteen captured whole-file preimages

The 12 old catalogs, settings and both UI files have captured preimages; the other 92 protected prior paths are bound by the reconciled 94-entry predecessor manifest. New catalogs/tests have no old content to reconstruct.

| Preimage technical path | SHA-256 |
|---|---|
| `messages/conversation/admin-flow/sk.json` | `5a88b2e656520a3284b7678e7fe5c0106c56470aa745644b3e45cfc25e6e65b6` |
| `messages/conversation/admin-report-configuration/sk.json` | `80ce189174943723c81b124d1e2648574703a7e9bed60c03d749412e1cbbd334` |
| `messages/conversation/admin-reports/sk.json` | `4ed9bc1397f4177d52b265007a86c723417a9cbfd8d2a6ac5685087b2a02f5fd` |
| `messages/conversation/admin-settings/sk.json` | `10971602e767981286f1e7c41bc64eff0c2606f9b6c2904407275fa175fe018e` |
| `messages/conversation/ambassadors/sk.json` | `f90978f2fe35190a3672f4c3fcc1be013f01f74cf48fcbaa63c4e812281a0e5b` |
| `messages/conversation/clustering/sk.json` | `d767f70a90c7a4521cad3dc23d5bcd1abc2a405a2315734c88954d2d4ceeb807` |
| `messages/conversation/export-options/sk.json` | `5bb7fd0a4cb9a5664330ebf355355e806cb384b3b46210cd4402604d1d366042` |
| `messages/conversation/public-report/sk.json` | `f32cd217b38fdc0f215952b2bb536d037d21ba866eea23e9ed1a5aca3c59aab3` |
| `messages/conversation/results/sk.json` | `41b5f2ff8d861ab16e225854c530f775903570b2415071c03472c8088b266b87` |
| `messages/conversation/statements/sk.json` | `42597a8c5aedbd7f52969ebd3997a589ac0b0116ccf9f7c7ca9192350a9b1e93` |
| `messages/organization-admin/sk.json` | `492e3e985f57364ccf54b28fec92115c85d3500dcc0489a801c6a846b535d9f4` |
| `messages/organization-admin-activity/sk.json` | `f64be21fd47bf98c87b341e15b3a045a3bbbacba475dd70f29413b9d62bd576e` |
| `project.inlang/settings.json` | `7da7b4fc528316645c4d05371ab13d8809f8f6df5295ef8744128fdee4504ade` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte` | `647c07344b315e500565d43bb569bf1475787625c04ccd521354043bc7e08eb4` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/+page.svelte` | `9dc9afd4a2c7c2d48be04b786f60f5523cb88ef7dc117fc7bee781f40c1ce142` |

## Full 115-path before/after manifest

Statuses are Git porcelain enums. Status equality is independently bound by the full before/after status-byte digest, not inferred from file hashes.

| Technical path | Before status | After status | Before SHA-256 | After SHA-256 |
|---|---|---|---|---|
| `messages/account/cs.json` | ` M` | ` M` | `45a0cf59af5541e6a416e6b9d490a9fd194ae451d245022ddc3b4baa8f227488` | `45a0cf59af5541e6a416e6b9d490a9fd194ae451d245022ddc3b4baa8f227488` |
| `messages/account/en.json` | ` M` | ` M` | `b8f6ecd9fed60eb0169d38c3ebdb7c142a3b22417e21d491274f2813ba0367db` | `b8f6ecd9fed60eb0169d38c3ebdb7c142a3b22417e21d491274f2813ba0367db` |
| `messages/account/hu.json` | ` M` | ` M` | `19545d4fda17a0a04bbdaced76a3da65b2bf7538bfcdc4512b05ef5e0aaed804` | `19545d4fda17a0a04bbdaced76a3da65b2bf7538bfcdc4512b05ef5e0aaed804` |
| `messages/account/pl.json` | ` M` | ` M` | `8e37b6384fed3b31bc403385d726d213983df26aa4c43bd460dcf4e0c5283586` | `8e37b6384fed3b31bc403385d726d213983df26aa4c43bd460dcf4e0c5283586` |
| `messages/account/sk.json` | ` M` | ` M` | `ba5aac07c0c8002d494515fabe9a4d63b72b45bcfe7099eb4fb55849c7a12383` | `ba5aac07c0c8002d494515fabe9a4d63b72b45bcfe7099eb4fb55849c7a12383` |
| `messages/account/uk.json` | ` M` | ` M` | `b3a25152917466da8808851fceb0993fcfc8b130bac82f5badb224fe263231d4` | `b3a25152917466da8808851fceb0993fcfc8b130bac82f5badb224fe263231d4` |
| `messages/conversation/admin-flow/sk.json` | ` M` | ` M` | `58d5f0a22cef38308832c4f297bf7d57b593384708fa0cf8e4821d12b8a6e29d` | `58d5f0a22cef38308832c4f297bf7d57b593384708fa0cf8e4821d12b8a6e29d` |
| `messages/conversation/admin-report-configuration/sk.json` | ` M` | ` M` | `4b2993382c224223d53eafabbf12d28085c1b5c9d576fa5534d1d85dac7e98ac` | `4b2993382c224223d53eafabbf12d28085c1b5c9d576fa5534d1d85dac7e98ac` |
| `messages/conversation/admin-reports/sk.json` | ` M` | ` M` | `78b76e8b321a0e156eda222988b32920039ccfb13b629be1ae9608671117d7c7` | `78b76e8b321a0e156eda222988b32920039ccfb13b629be1ae9608671117d7c7` |
| `messages/conversation/admin-settings/sk.json` | ` M` | ` M` | `f80c86d080e7b7961369331fd445cffd584800fa0ca6863b1c26e1507e056a0f` | `f80c86d080e7b7961369331fd445cffd584800fa0ca6863b1c26e1507e056a0f` |
| `messages/conversation/ambassadors/sk.json` | ` M` | ` M` | `8d3a07af73de1f703b76997b49f82027da9ecc681637fb6e3ee4033d817c4e10` | `8d3a07af73de1f703b76997b49f82027da9ecc681637fb6e3ee4033d817c4e10` |
| `messages/conversation/clustering/sk.json` | ` M` | ` M` | `bb610cc262ea1c22c40e9f494c2c58b3dca1411214daff1bcac71d87ac050007` | `bb610cc262ea1c22c40e9f494c2c58b3dca1411214daff1bcac71d87ac050007` |
| `messages/conversation/export-options/sk.json` | ` M` | ` M` | `98ae2ba6db8a415d9bbf40a7b80f26dc40a5e8900591c57f93d2ee1ff17864ad` | `98ae2ba6db8a415d9bbf40a7b80f26dc40a5e8900591c57f93d2ee1ff17864ad` |
| `messages/conversation/public-report/sk.json` | ` M` | ` M` | `af5d93061f9cd1b4dabb0459ef296c71b569f9bf4b35a488b7155f1c211098d8` | `af5d93061f9cd1b4dabb0459ef296c71b569f9bf4b35a488b7155f1c211098d8` |
| `messages/conversation/results/sk.json` | ` M` | ` M` | `fa81bf83660243140b8d003abe3916e2cd3384f49bb455612af01114b46706ef` | `fa81bf83660243140b8d003abe3916e2cd3384f49bb455612af01114b46706ef` |
| `messages/conversation/statements/sk.json` | ` M` | ` M` | `6a85f43e93097771ac855da67605c010ae3a4e7094db7cdea1758697e4157e50` | `6a85f43e93097771ac855da67605c010ae3a4e7094db7cdea1758697e4157e50` |
| `messages/organization-admin-activity/sk.json` | ` M` | ` M` | `17a56df2f10fb9ff06a42a3f125b488544f568c3e86248b60b321ae1919a1db4` | `17a56df2f10fb9ff06a42a3f125b488544f568c3e86248b60b321ae1919a1db4` |
| `messages/organization-admin/sk.json` | ` M` | ` M` | `4d22534a751f930c35504cae6cd5ae86ab534e668a05fbb0a7d7ef8b5ec3c551` | `4d22534a751f930c35504cae6cd5ae86ab534e668a05fbb0a7d7ef8b5ec3c551` |
| `messages/organization-authorization/cs.json` | `??` | `??` | `103c7ed29bc379fe3b62451cdcff55348fbfeae9d612bbc9c6143360000836c9` | `103c7ed29bc379fe3b62451cdcff55348fbfeae9d612bbc9c6143360000836c9` |
| `messages/organization-authorization/en.json` | `??` | `??` | `f7c449f9bd2de127bb24ba6443786c508736ddd009cd7410b337b8f58339ccd9` | `f7c449f9bd2de127bb24ba6443786c508736ddd009cd7410b337b8f58339ccd9` |
| `messages/organization-authorization/hu.json` | `??` | `??` | `f317d99edd9a481adab010badadf7a63d1f4b4ec8678d6805f8d8c360ea69a8a` | `f317d99edd9a481adab010badadf7a63d1f4b4ec8678d6805f8d8c360ea69a8a` |
| `messages/organization-authorization/pl.json` | `??` | `??` | `af46e7b274a535afbe0f1e0916106539b242c006c76b3ce3520a7c3ab5c6917c` | `af46e7b274a535afbe0f1e0916106539b242c006c76b3ce3520a7c3ab5c6917c` |
| `messages/organization-authorization/sk.json` | `??` | `??` | `52cd481121c5472f4e1745fde3a26e0b36f3880fa05a6888c3ea009215b02012` | `52cd481121c5472f4e1745fde3a26e0b36f3880fa05a6888c3ea009215b02012` |
| `messages/organization-authorization/uk.json` | `??` | `??` | `fff20764dc0b4b374cbedc2e6301e3ff6d2904fb0a65ffd062844de1370a81a8` | `fff20764dc0b4b374cbedc2e6301e3ff6d2904fb0a65ffd062844de1370a81a8` |
| `messages/organization-invitations/cs.json` | `??` | `??` | `7d5d87295a13ce1e17965092119a4209da2ec7b001af7672e33f7ee7e537a83b` | `7d5d87295a13ce1e17965092119a4209da2ec7b001af7672e33f7ee7e537a83b` |
| `messages/organization-invitations/en.json` | `??` | `??` | `269f1966d30055a0850a23762918cd3cac59f768fbe3d1f2bebcecbe02f30f0f` | `269f1966d30055a0850a23762918cd3cac59f768fbe3d1f2bebcecbe02f30f0f` |
| `messages/organization-invitations/hu.json` | `??` | `??` | `884c33f5fd292d61797bc1ab56ef28af54ce512dfb5953dfa2845f78bd37d28e` | `884c33f5fd292d61797bc1ab56ef28af54ce512dfb5953dfa2845f78bd37d28e` |
| `messages/organization-invitations/pl.json` | `??` | `??` | `c9fc128d697ba81271c1a0b8a424eeee58d78be07a1725c53805ecda8f79dc23` | `c9fc128d697ba81271c1a0b8a424eeee58d78be07a1725c53805ecda8f79dc23` |
| `messages/organization-invitations/sk.json` | `??` | `??` | `e293575ea72a31e371f374899e00957d5520367443108ac98293bf083ad6b25b` | `e293575ea72a31e371f374899e00957d5520367443108ac98293bf083ad6b25b` |
| `messages/organization-invitations/uk.json` | `??` | `??` | `7236d37731569d4b58bcf05a5dad5a0521802f26f172a951768354f17ce7b9a5` | `7236d37731569d4b58bcf05a5dad5a0521802f26f172a951768354f17ce7b9a5` |
| `messages/organization-statement-status/cs.json` | `??` | `??` | `2b74b146a9fc20cd4555a3601ecdb5d641687a9206c23142e9ec2b5233622c2f` | `2b74b146a9fc20cd4555a3601ecdb5d641687a9206c23142e9ec2b5233622c2f` |
| `messages/organization-statement-status/en.json` | `??` | `??` | `b2f6cf5f55753cb9b11472f411d85ce999308240c5e5d26cbfc6a8b4c22ba0d3` | `b2f6cf5f55753cb9b11472f411d85ce999308240c5e5d26cbfc6a8b4c22ba0d3` |
| `messages/organization-statement-status/hu.json` | `??` | `??` | `151691de70b617cb0dbca6a57b8f525dd86069bf1a36f4afad713f40e5c93595` | `151691de70b617cb0dbca6a57b8f525dd86069bf1a36f4afad713f40e5c93595` |
| `messages/organization-statement-status/pl.json` | `??` | `??` | `4bf5fbe09918ef03bb541294490987cd4331f4c027a03fae9d87289961f2c7b1` | `4bf5fbe09918ef03bb541294490987cd4331f4c027a03fae9d87289961f2c7b1` |
| `messages/organization-statement-status/sk.json` | `??` | `??` | `ea827207b6ce574067aaba8ba2dbbe29c0c0a9faf536c2a50b0a9af927b35b3c` | `ea827207b6ce574067aaba8ba2dbbe29c0c0a9faf536c2a50b0a9af927b35b3c` |
| `messages/organization-statement-status/uk.json` | `??` | `??` | `a70fc89049ac28ee7818c10c17bd29b73b8c0e840819b966401abe758417d3f4` | `a70fc89049ac28ee7818c10c17bd29b73b8c0e840819b966401abe758417d3f4` |
| `messages/organization-workspace/cs.json` | `??` | `??` | `764365e8177daea7b064a15500c83c513dbfec1b739961b5ed13787b70288507` | `764365e8177daea7b064a15500c83c513dbfec1b739961b5ed13787b70288507` |
| `messages/organization-workspace/en.json` | `??` | `??` | `0e98b6e568c44d3c0d30e2857b528ec7e2af3d6b413e3189cd84d52833c0f693` | `0e98b6e568c44d3c0d30e2857b528ec7e2af3d6b413e3189cd84d52833c0f693` |
| `messages/organization-workspace/hu.json` | `??` | `??` | `7caac43c4becda9ec69bf97871f3ff82a65e69ee90978c6a56447ead07a7b98a` | `7caac43c4becda9ec69bf97871f3ff82a65e69ee90978c6a56447ead07a7b98a` |
| `messages/organization-workspace/pl.json` | `??` | `??` | `8c6964e8184712f255feb204eff13e930cb7b7a2a23d3f8ca177703aca8cc4aa` | `8c6964e8184712f255feb204eff13e930cb7b7a2a23d3f8ca177703aca8cc4aa` |
| `messages/organization-workspace/sk.json` | `??` | `??` | `f8a2a190af4fd737a91fe42ce000907254c309e4562f7d7d01c3dfa037f61a2c` | `f8a2a190af4fd737a91fe42ce000907254c309e4562f7d7d01c3dfa037f61a2c` |
| `messages/organization-workspace/uk.json` | `??` | `??` | `9dfb4566eca47ede031627fa22b34da2cc0ee0e807684a51e7772f8e4448a78e` | `9dfb4566eca47ede031627fa22b34da2cc0ee0e807684a51e7772f8e4448a78e` |
| `project.inlang/settings.json` | ` M` | ` M` | `2f188db86962346637b752fce0b1aa3926151f44596871228993a3547a6de463` | `2f188db86962346637b752fce0b1aa3926151f44596871228993a3547a6de463` |
| `src/hooks.server.ts` | ` M` | ` M` | `8d04230ca6c85682047c4a8caad34b9b8a93250cc1775934b3abf45be8896e38` | `8d04230ca6c85682047c4a8caad34b9b8a93250cc1775934b3abf45be8896e38` |
| `src/lib/components/organization-admin-sidebar.svelte` | ` M` | ` M` | `b704b0bdd877f794f9b96f062faa686edf7b568c76194298a4140baca9ee4a0c` | `b704b0bdd877f794f9b96f062faa686edf7b568c76194298a4140baca9ee4a0c` |
| `src/lib/opinion-terminology.spec.ts` | `??` | `??` | `ad310d1638dedf562b1821907159f97f196e3d6b76a22a82b1bceea54e305de8` | `ad310d1638dedf562b1821907159f97f196e3d6b76a22a82b1bceea54e305de8` |
| `src/lib/organization-invitation-presentation.ts` | `??` | `??` | `43eebb26487e9a1661cdb6c79b11f2f658411369dae3c81ad5c6a412f667dc8f` | `43eebb26487e9a1661cdb6c79b11f2f658411369dae3c81ad5c6a412f667dc8f` |
| `src/lib/organization-invitation.spec.ts` | `??` | `??` | `832151fca8c6ecfbcdcbcd13c2a5679691d4aa1ebbf072b396f60f560204054b` | `832151fca8c6ecfbcdcbcd13c2a5679691d4aa1ebbf072b396f60f560204054b` |
| `src/lib/organization-invitation.ts` | `??` | `??` | `fa237cfaa26327d5eaa7b0a87fc9e493ec20b31e2ee2957a0bf43a84b9c3d9f1` | `fa237cfaa26327d5eaa7b0a87fc9e493ec20b31e2ee2957a0bf43a84b9c3d9f1` |
| `src/lib/sentry.spec.ts` | ` M` | ` M` | `d7f32215c2e92cc515a37513422a3b63d92f92ed5e9ece252a2a2ab5767ea0d5` | `d7f32215c2e92cc515a37513422a3b63d92f92ed5e9ece252a2a2ab5767ea0d5` |
| `src/lib/sentry.ts` | ` M` | ` M` | `1568d8eeccfaa50f3419a527c0afc1c5752a8ccbbc792ba6968e28b9642fdcac` | `1568d8eeccfaa50f3419a527c0afc1c5752a8ccbbc792ba6968e28b9642fdcac` |
| `src/lib/server/account-authorization.ts` | ` M` | ` M` | `b8ad45e6b045d9d07610967128cf0892a23b9185de3828c818b7cab469d81322` | `b8ad45e6b045d9d07610967128cf0892a23b9185de3828c818b7cab469d81322` |
| `src/lib/server/account-organization-discovery.spec.ts` | `??` | `??` | `2719d91d02cbe0ff91a72edee96f2e19bef7e26acb61de4186a760ec1f626285` | `2719d91d02cbe0ff91a72edee96f2e19bef7e26acb61de4186a760ec1f626285` |
| `src/lib/server/account-organization-discovery.ts` | `??` | `??` | `bc930755be5b9c5a149cfba590dad026bbc53649b29c9bc70cb89eb6192037e6` | `bc930755be5b9c5a149cfba590dad026bbc53649b29c9bc70cb89eb6192037e6` |
| `src/lib/server/auth-email.spec.ts` | ` M` | ` M` | `5df3459ad10770e27066a6041873e805e2f7c0237b01e326b762f03d302007e6` | `5df3459ad10770e27066a6041873e805e2f7c0237b01e326b762f03d302007e6` |
| `src/lib/server/auth-email.ts` | ` M` | ` M` | `ab10787c4c9cb33e80482f40a73fb3c9247b086eceade63abb73d09cfab1f685` | `ab10787c4c9cb33e80482f40a73fb3c9247b086eceade63abb73d09cfab1f685` |
| `src/lib/server/auth-invitation-wiring.spec.ts` | `??` | `??` | `fde30115e604b9116347c49090bacda54f8d247e96ed2eaddf099f7d17ac09dc` | `fde30115e604b9116347c49090bacda54f8d247e96ed2eaddf099f7d17ac09dc` |
| `src/lib/server/auth-organization-invitation-access.spec.ts` | `??` | `??` | `0eafae30565f020c9af2fb3dd8d0572f8e8217ab60722ea56f5ba63256c4d14b` | `0eafae30565f020c9af2fb3dd8d0572f8e8217ab60722ea56f5ba63256c4d14b` |
| `src/lib/server/auth-organization-invitation-access.ts` | `??` | `??` | `e668493cc96178b05cdf3743901a06a650b63945c1fd22b048287f67f7a5ac93` | `e668493cc96178b05cdf3743901a06a650b63945c1fd22b048287f67f7a5ac93` |
| `src/lib/server/auth-organization-invitation-audit.spec.ts` | `??` | `??` | `9079cb94d0ea3ac6d2b4bb42f760dd7197c3d7412451e86a4cf0c927c26ecc3c` | `9079cb94d0ea3ac6d2b4bb42f760dd7197c3d7412451e86a4cf0c927c26ecc3c` |
| `src/lib/server/auth-organization-invitation-audit.ts` | `??` | `??` | `e0ef30b63ae3c6c6610800998aa384068fbdaae0c375035c1a96a828afa39c85` | `e0ef30b63ae3c6c6610800998aa384068fbdaae0c375035c1a96a828afa39c85` |
| `src/lib/server/auth-redirect.spec.ts` | ` M` | ` M` | `0b2ed42aea6dd5c583cd6f7e2d9226831a0f7728854ae2d96b877d39b6b4c729` | `0b2ed42aea6dd5c583cd6f7e2d9226831a0f7728854ae2d96b877d39b6b4c729` |
| `src/lib/server/auth-redirect.ts` | ` M` | ` M` | `e5c73cfe8f40c2a7de8303d7e340b7facdbc858b82eb16f2bfc7a49a895fcb24` | `e5c73cfe8f40c2a7de8303d7e340b7facdbc858b82eb16f2bfc7a49a895fcb24` |
| `src/lib/server/auth.ts` | ` M` | ` M` | `849b754e5e986d2f46515a0d010d0833cd0f21446cc2e6f5fde8349be56623e8` | `849b754e5e986d2f46515a0d010d0833cd0f21446cc2e6f5fde8349be56623e8` |
| `src/lib/server/authorization-localization.spec.ts` | `??` | `??` | `fcda4c9b2a94d80e86f76751eb5993869e21054915550079ac1c1e99f646293a` | `fcda4c9b2a94d80e86f76751eb5993869e21054915550079ac1c1e99f646293a` |
| `src/lib/server/organization-authorization.ts` | ` M` | ` M` | `3c9c6cd76080c35bcee5028caaf6cfe5f669bc290ca641793301a8f89ab2c673` | `3c9c6cd76080c35bcee5028caaf6cfe5f669bc290ca641793301a8f89ab2c673` |
| `src/lib/server/organization-navigation.ts` | ` M` | ` M` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` | `0b627f9483e5d6fac76ec6b32c1f587fee66b5cd43b4da20d17e744694f71684` |
| `src/lib/server/organization-workspace-overview.spec.ts` | `??` | `??` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` | `7ea86d278b85190b41585c8fd1296218e8b2af76c023fc8e3fbafb6ed965c630` |
| `src/lib/server/organization-workspace-overview.ts` | `??` | `??` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` | `a902667fe2759b95c938972c5599d78dfca67ffe61355806b76614b3cfb8ef36` |
| `src/lib/server/repositories/ambassadors.ts` | ` M` | ` M` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` | `7b019e28d55524555d18fb083428dcd7ebf294186def27994dd5ebe80ed97cb6` |
| `src/lib/server/repositories/organization-invitations.spec.ts` | `??` | `??` | `03d5d3f005f6d2116b10078643eb6fd8b797431009d4c726bf085a2de823f8bd` | `03d5d3f005f6d2116b10078643eb6fd8b797431009d4c726bf085a2de823f8bd` |
| `src/lib/server/repositories/organization-invitations.ts` | `??` | `??` | `6fc5dd172cbc9b15cfdbad0cb09aea2597a0647a23aa8c621b85cebfa9947dae` | `6fc5dd172cbc9b15cfdbad0cb09aea2597a0647a23aa8c621b85cebfa9947dae` |
| `src/lib/server/repositories/organizations-discovery.spec.ts` | `??` | `??` | `117e2b2419dfe54a33732f7f40bfb0d083a8160c0e47c9f69f202e18cd17d6c4` | `117e2b2419dfe54a33732f7f40bfb0d083a8160c0e47c9f69f202e18cd17d6c4` |
| `src/lib/server/repositories/organizations-statement-metadata.spec.ts` | `??` | `??` | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` | `97c5aee4990d79e1ab911fafb94cd162bda6cc301bdcc276f37221a63c83b409` |
| `src/lib/server/repositories/organizations.ts` | ` M` | ` M` | `d958e31891c4c8986a45bf8651836d75605d2d950d3c28f7ecc24ad948b78e9c` | `d958e31891c4c8986a45bf8651836d75605d2d950d3c28f7ecc24ad948b78e9c` |
| `src/routes/(account)/+layout.server.ts` | ` M` | ` M` | `0d2e169f7d12b9db64530ef0d54240d0aa544cdc16eade31b126c8de907c7a9f` | `0d2e169f7d12b9db64530ef0d54240d0aa544cdc16eade31b126c8de907c7a9f` |
| `src/routes/(account)/account/+page.server.ts` | ` M` | ` M` | `367cdbc06813864dac60387e2fe47691ae812bce0e8ffa16a9de7fd686920332` | `367cdbc06813864dac60387e2fe47691ae812bce0e8ffa16a9de7fd686920332` |
| `src/routes/(account)/account/+page.svelte` | ` M` | ` M` | `04edccfc1a659065e1ac3434f6a7f73eedad80376e86cd14bf21988c719bfdd4` | `04edccfc1a659065e1ac3434f6a7f73eedad80376e86cd14bf21988c719bfdd4` |
| `src/routes/(account)/account/discovery.svelte.spec.ts` | `??` | `??` | `cd510c7a462aade8a4fe5dbb8b014d506f9beb8afbc8e5c9341c6e9111c0d8e9` | `cd510c7a462aade8a4fe5dbb8b014d506f9beb8afbc8e5c9341c6e9111c0d8e9` |
| `src/routes/(account)/account/invitations/[invitationId]/+page.server.ts` | `??` | `??` | `7420bef0e9fa3e9d28aa3739b2a19e2314b6959305d6b4396f09593adae7d73d` | `7420bef0e9fa3e9d28aa3739b2a19e2314b6959305d6b4396f09593adae7d73d` |
| `src/routes/(account)/account/invitations/[invitationId]/+page.svelte` | `??` | `??` | `dc73cbc98173d7127eb8f515dd6f93840f8ca38e790276b71df02bd87e8c2acd` | `dc73cbc98173d7127eb8f515dd6f93840f8ca38e790276b71df02bd87e8c2acd` |
| `src/routes/(account)/account/invitations/[invitationId]/invitation-consent.svelte.spec.ts` | `??` | `??` | `644f498edf9684e41bfcc06562254279c74eb470312985d7024c4baf615e481c` | `644f498edf9684e41bfcc06562254279c74eb470312985d7024c4baf615e481c` |
| `src/routes/(account)/account/invitations/[invitationId]/page.server.spec.ts` | `??` | `??` | `def0b5df4ac6b479ddfaa73080847c947a8631cebbe3f981fe62dc8e95f04979` | `def0b5df4ac6b479ddfaa73080847c947a8631cebbe3f981fe62dc8e95f04979` |
| `src/routes/(account)/account/page.server.spec.ts` | `??` | `??` | `4bf3c51812841ebc7d7c1eb3813808d4782d72f27cba56de250b87705bbdad3b` | `4bf3c51812841ebc7d7c1eb3813808d4782d72f27cba56de250b87705bbdad3b` |
| `src/routes/(account)/layout.server.spec.ts` | `??` | `??` | `8e20b120129f0d2dcdb45c837f5a66f6782928ad2c1008ad965384bf6005554b` | `8e20b120129f0d2dcdb45c837f5a66f6782928ad2c1008ad965384bf6005554b` |
| `src/routes/(auth)/+layout.server.ts` | ` M` | ` M` | `e31b32f3ab12012a98545c3d461891cbffed708084155bc5c1e29eadd7601e8f` | `e31b32f3ab12012a98545c3d461891cbffed708084155bc5c1e29eadd7601e8f` |
| `src/routes/(auth)/auth-continuity.server.spec.ts` | `??` | `??` | `f388653f6fba2c20fd4854e62bb2424ce6cd8b5d2955574f43a94bd0977799c5` | `f388653f6fba2c20fd4854e62bb2424ce6cd8b5d2955574f43a94bd0977799c5` |
| `src/routes/(auth)/layout.server.spec.ts` | `??` | `??` | `d402c44a21ed918fdc5d1537876a6aeff51da10187ca6f270ad10b2d33f15b87` | `d402c44a21ed918fdc5d1537876a6aeff51da10187ca6f270ad10b2d33f15b87` |
| `src/routes/(org)/o/[organizationSlug]/admin/+page.server.ts` | ` M` | ` M` | `5351cf48a3ef48def97e62448a180381167c8133fa289fb1499233486aa2a6d2` | `5351cf48a3ef48def97e62448a180381167c8133fa289fb1499233486aa2a6d2` |
| `src/routes/(org)/o/[organizationSlug]/admin/+page.svelte` | ` M` | ` M` | `b08dfd8dc30925ced4966b7a4cbe6ea07447dd40e5448aadab4f95cc26b9356d` | `b08dfd8dc30925ced4966b7a4cbe6ea07447dd40e5448aadab4f95cc26b9356d` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.server.ts` | ` M` | ` M` | `a268390aa657b31e4c5472586ed63d7cf51a1e78190562ef39bd75d6bc74beb6` | `a268390aa657b31e4c5472586ed63d7cf51a1e78190562ef39bd75d6bc74beb6` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/+page.svelte` | ` M` | ` M` | `6c61112f9b1c893e42dff3579ee7cc26e4a4d64d63cffa02cb318b581623f4e7` | `6c61112f9b1c893e42dff3579ee7cc26e4a4d64d63cffa02cb318b581623f4e7` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/+layout.server.ts` | ` M` | ` M` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` | `bb370b00b99e7bdf73aaf20f176fd44f66f5629be6f53d5ecf3c8fdaa9223f71` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/+page.server.ts` | `??` | `??` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` | `582f454325af0c6dbabb0e58ca17788e777a7e8d85d0a7c31885a54a02e68a1c` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/access/page.server.spec.ts` | `??` | `??` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` | `9e84c9dcc0d0e3da48a798737fb41912dc6e0dbf92229d8903def3abc1b75af1` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/layout.server.spec.ts` | `??` | `??` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` | `4cc6d27184cb67ca99cfc3e5c909d06231cb5c6291252dab5174fab892ff3071` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/+page.svelte` | ` M` | ` M` | `2e101cf9981b288063a8185b99a33b61f12cea17ec6b523fe7c33e1f1bd2759e` | `2e101cf9981b288063a8185b99a33b61f12cea17ec6b523fe7c33e1f1bd2759e` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/[statementId]/+page.svelte` | ` M` | ` M` | `7e4a32b2c4f938bf5b7d4e9d4aa09cb9bd4bf174ec1bb255eb18462ecbd4126b` | `7e4a32b2c4f938bf5b7d4e9d4aa09cb9bd4bf174ec1bb255eb18462ecbd4126b` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/creation-permission.svelte.spec.ts` | `??` | `??` | `596dc6201562261263b4853efc1464bd448d3e082b5225e22cc0db200ffc065d` | `596dc6201562261263b4853efc1464bd448d3e082b5225e22cc0db200ffc065d` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/+page.server.ts` | ` M` | ` M` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` | `af24455d46f76b15d2056b1795298f49697aea87424fcd7b7a2387262d31f988` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/new/page.server.spec.ts` | `??` | `??` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` | `4e190f50f448d1e259762f561b3639fba2e0d61c5604219496f1a672ae01b80c` |
| `src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/statements/opinion-terminology.svelte.spec.ts` | `??` | `??` | `36c9aca52dbc7cecd24749ae37b76ce81377fb8aae3da5ee014634c887af5c08` | `36c9aca52dbc7cecd24749ae37b76ce81377fb8aae3da5ee014634c887af5c08` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.server.spec.ts` | `??` | `??` | `297b0c64f2c0401776452b7b9df332cdd702d09e2f7c7282be5cb899d54ff4e8` | `297b0c64f2c0401776452b7b9df332cdd702d09e2f7c7282be5cb899d54ff4e8` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.spec-fixtures.ts` | `??` | `??` | `3f6dd592b55b6b531c7f0920c3c9b5ba46819e9ae555ca40e8517f75baf67969` | `3f6dd592b55b6b531c7f0920c3c9b5ba46819e9ae555ca40e8517f75baf67969` |
| `src/routes/(org)/o/[organizationSlug]/admin/discovery.svelte.spec.ts` | `??` | `??` | `e80b7456370c59078393cc2a375f8665952f57164ed533f93b312d7aade9a853` | `e80b7456370c59078393cc2a375f8665952f57164ed533f93b312d7aade9a853` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/+page.server.ts` | ` M` | ` M` | `64b0714c6ffc71a3202ef3976c572604f613a9f80fc0d5f56e1d686efd776391` | `64b0714c6ffc71a3202ef3976c572604f613a9f80fc0d5f56e1d686efd776391` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/+page.svelte` | ` M` | ` M` | `75f71f69a0c5b650e4b0266770c435993a1de42ed583f7c3f9f79ebee2baac03` | `75f71f69a0c5b650e4b0266770c435993a1de42ed583f7c3f9f79ebee2baac03` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.spec.ts` | `??` | `??` | `0d8bab0fab0f28777509eccc63d655753cc0a212f2f11d530527ef6e046e3f94` | `0d8bab0fab0f28777509eccc63d655753cc0a212f2f11d530527ef6e046e3f94` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.svelte` | `??` | `??` | `174568c8a5b921c36b0a545beb544dbae5e5c28228ccd9254e07ae0534ef4543` | `174568c8a5b921c36b0a545beb544dbae5e5c28228ccd9254e07ae0534ef4543` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations-panel.svelte.spec.ts` | `??` | `??` | `89c37495a24dc849fb71f8ba907afa82eb056a9ec60526ca1e677f775dddfe03` | `89c37495a24dc849fb71f8ba907afa82eb056a9ec60526ca1e677f775dddfe03` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations.remote.spec.ts` | `??` | `??` | `3581556205b24efb50ca4ad7d0a3f7a90660c1a86caacb7d67ff3a7e6744c1be` | `3581556205b24efb50ca4ad7d0a3f7a90660c1a86caacb7d67ff3a7e6744c1be` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/invitations.remote.ts` | `??` | `??` | `b2f145f98cca9302401ebd8fe1ebafdf6afeeeff2656143524faf139eb57bb7c` | `b2f145f98cca9302401ebd8fe1ebafdf6afeeeff2656143524faf139eb57bb7c` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/members-loader.spec.ts` | `??` | `??` | `3a1ee2e074ef1fb7e8ca3d37ff2e4bd0f875052254c75e8099ee07f87beba33d` | `3a1ee2e074ef1fb7e8ca3d37ff2e4bd0f875052254c75e8099ee07f87beba33d` |
| `src/routes/(org)/o/[organizationSlug]/admin/members/members-page.svelte.spec.ts` | `??` | `??` | `bde5b882ebb44d515ed0b4dcd79d0ce54f725b5388dbf536d1ae90f8f2c9e63a` | `bde5b882ebb44d515ed0b4dcd79d0ce54f725b5388dbf536d1ae90f8f2c9e63a` |
| `src/routes/(org)/o/[organizationSlug]/admin/sidebar-discovery.spec-fixture.svelte` | `??` | `??` | `32b0c1e449f0a539c6560638d40013da3f0f7e75c2f1d2ccd075a9a04e7f851e` | `32b0c1e449f0a539c6560638d40013da3f0f7e75c2f1d2ccd075a9a04e7f851e` |
