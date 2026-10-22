# Direct 0022 DDL ↔ TypeScript source matrix

## Verdict: STATIC_SOURCE_MATCH — bounded source comparison only

Independent, static text parsing only. Candidate: `/var/folders/_7/px5lzgc975df7638q14ctdmw0000gn/T/juno-release-j87acj6_/candidate`; supplied HEAD `b865449219fe04c546650c62bf36c90fb40041e2`. This review did not independently reread HEAD. The matrix targets actual candidate DDL, snapshot and TypeScript bytes, not a claim that Root copying proves correctness. The nine frozen shared files independently compare byte-equal to Root and to the hashes below. No source files were written.

MATCH below means the listed finite source property matched; it is not migration compatibility or runtime certification. The five previously explicit gaps are resolved by the narrowly scoped completion below; no completed column/index/FK/export/action review was rerun.

Abbreviations: E=`src/lib/server/db/organization/conversation-embeds.schema.ts`; R=`src/lib/server/db/organization/conversation-reports.schema.ts`; A=`src/lib/server/db/organization/analysis.schema.ts`; O=`src/lib/server/db/organization/analysis-card-output.schema.ts`; V=`src/lib/server/db/organization/events.schema.ts`. DDL=`drizzle/organization/0022_tired_rocket_raccoon.sql`.

## Columns: direct DDL, TS and snapshot

| Table.column | Type / nullable / default | Result | TS location |
| --- | --- | --- | --- |
| conversation_embed_placement.authorization_mode | text / no / legacy | MATCH | E:133 |
| conversation_report.name | text / yes / absent | MATCH; DDL adds the column, rather than relaxing an existing column | R:32; DDL:15 |
| conversation_report.output_card_ids | jsonb / no / empty JSON array | MATCH | R:33 |
| cluster_result_card_output.organization_id | text / no / absent | MATCH | O:10 |
| cluster_result_card_output.conversation_id | text / no / absent | MATCH | O:11 |
| cluster_result_card_output.result_id | text / no / absent | MATCH | O:12 |
| cluster_result_card_output.flow_card_id | text / no / absent | MATCH | O:13 |
| cluster_result_card_output.aggregate | jsonb / no / absent | MATCH | O:14 |

The first report-name helper assumed a nullability alteration and returned false. Bounded statement classification established ADD COLUMN with text and no NOT NULL/default. This is a helper assumption corrected here, not a source DIFF.

## Checks: direct DDL ↔ TS ↔ snapshot

| Constraint | Checked technical surface | Result | TS location |
| --- | --- | --- | --- |
| conversation_embed_placement_name_check | name; btrim, length; upper bound 200 | MATCH | E:189 |
| conversation_embed_placement_authorization_mode_check | authorization_mode; legacy/conversation allowlist | MATCH | E:193 |
| conversation_embed_placement_conversation_authorization_check | authorization_mode, source_id, host_id, origin_rules; conversation-mode required source, null host, nonempty origins | MATCH | E:197 |
| conversation_report_name_check | name; nullable, char_length upper bound 200 | MATCH | R:84 |
| conversation_report_output_card_ids_check | output_card_ids; jsonb_typeof array | MATCH | R:88 |
| cluster_result_card_output_version_check | aggregate, flow_card_id; object/version/card identity checks including coalesce | MATCH | O:39 |
| organization_event_event_type_check | event_type complete allowlist including conversation.report.presentation-updated | MATCH | V:147 |

The initial seven whole-expression comparisons matched after identifier-double-quote and whitespace normalization. The narrowly scoped completion replaced that normalization assurance with SQL lexical-token comparison, retaining complete single-quoted literal contents, whitespace inside literals, casts, operators and parentheses. All seven DDL/TS/snapshot full token sequences and literal-token subsequences match. No different predicate or cast meaning was normalized away. See completion gap 3 below.

## Index, primary key and foreign keys

| Identifier | Ordered fields / predicate / actions | Result |
| --- | --- | --- |
| conversation_exploratory_analysis_run_actor_active_uidx | organization_id, conversation_id, requested_by_user_id; unique btree; status active set pending/dispatched/processing | MATCH: DDL↔snapshot columns and predicate; TS↔snapshot columns and predicate, A:372 |
| cluster_result_card_output_pk | organization_id, conversation_id, result_id, flow_card_id | MATCH: DDL↔snapshot order; TS property sequence agrees |
| cluster_result_card_output_result_fk | local organization_id, conversation_id, result_id → public.analysis_result organization_id, conversation_id, id; delete CASCADE; update NO ACTION | MATCH: direct DDL↔snapshot and TS↔snapshot local/remote sequence, target identifier and actions; O:21 |
| cluster_result_card_output_card_fk | local organization_id, conversation_id, flow_card_id → public.conversation_flow_card organization_id, conversation_id, id; delete RESTRICT; update NO ACTION | MATCH: direct DDL↔snapshot and TS↔snapshot local/remote sequence, target identifier and actions; O:30 |
| FK target existing uniqueness | analysis_result_tenant_id_uidx; conversation_flow_card_tenant_id_uidx; each exactly organization_id, conversation_id, id | MATCH: existing 0021 uniqueConstraints, unchanged in 0022; ordinary nonpartial, nonexpression unique constraints; TS unique definitions agree |
| Removed constraints/index | conversation_embed_placement_conversation_name_uidx; prior name check; prior organization-event check; conversation_exploratory_analysis_run_active_uidx | MATCH: complete removed/same-name-changed constraint inventory for the five touched tables is reconciled below |

The actor-active index is a future DDL change, not an applied policy. Existing requested_by_user_id is used; no new actor column was inventoried. No ON CONFLICT rescan was needed or performed; the earlier review's bounded observations remain separate evidence.

## Minimal export and typed event boundary

| Surface | Result |
| --- | --- |
| src/lib/server/db/organization/schema.ts | MATCH: HEAD comparison has exactly one added line and no removals; new re-export path ./analysis-card-output.schema only |
| src/lib/server/organization-events.ts metadata | MATCH: HEAD comparison inserts conversation.report.presentation-updated with private visibility and permanent retention, lines 41–44 |
| Typed presentation payload | MATCH: insertion at lines 269–280 is a required report subject-data container, not a report entity snapshot; visibilityBefore/visibilityAfter public/private enums; hadName, hasName, nameChanged, outputCardsChanged boolean fields; outputCardCountBefore/outputCardCountAfter numeric fields |
| Typed module minimality | MATCH for bounded diff: 16 additions, zero removals, no added import paths or new named types; no aggregate-reader/worker/Python/UI additions established by these hunks |
| Payload full type identity boundary | MATCH: OrganizationEventDataMap selects the report subject-data container; OrganizationEventDetails binds eventType to its indexed data type. OrganizationEventInput carries organizationId, optional conversationId and optional subjectId outside payload data. No reportId/name/outputCardIds content fields are asserted to exist in this event addition. Dormant addition; no producer activation certified. |

## Journal / snapshot bindings

MATCH: journal has 23 entries, final tag 0022_tired_rocket_raccoon; first 22 entries equal candidate HEAD predecessor journal, read through a read-only Git object lookup. Snapshot prevId equals 0021 snapshot id. Root byte equality was independently confirmed for the nine frozen artifacts; historical author-freeze provenance uses the earlier report's verification, not a new whole-source recapture. Author finish/fix documents were privately processed for bounded references and hashing. No broader architecture/localization/gate review was attempted.

## Referenced candidate source SHA-256

| Technical path | SHA-256 |
| --- | --- |
| drizzle/organization/0022_tired_rocket_raccoon.sql | 7d0edacf41da176edbf1d2cc4c685bb3b86681594f6da54eb33f3364da7dec12 |
| drizzle/organization/meta/0022_snapshot.json | d630f5fa00b0424f3bd3fc98f0c89ac25dc43756d6b72bfb620fc82534a47e65 |
| drizzle/organization/meta/_journal.json | 9089897a0367356232b665ef06e2732c357e341881ec946bb99ca577d40f0ce4 |
| E | 8a62c7d281f643c3f26b59325a3a3ee79195cf7740ac885823dcd1e4dc042801 |
| A | 5e83b3984a062030bd6d005caaefdb271a93ac58d1c6192eeee9816c9786cd30 |
| R | 6ac21a51c64b30517553915e90fe721bb9a6de870268f8a91be68ae89364638a |
| O | b5c82852af8ad15ff17287f25e40354b201a32dc889283bbdbb48ce96e6e5e01 |
| V | 12e56eb3806c53addbd207b4816c3a1a22d9be8a8046680dbdb3fff1aa9ce254 |
| src/lib/server/db/organization/schema.ts | 4f3597e152f4e29f3c1d45498a791e16d17f94648daa12f3a7a69bd3b8f0378c |
| src/lib/server/organization-events.ts | e4b8f9d09267da6a0e65565d8a022263f4037d9cc4d0c4e858d8ffb77e93b324 |
| src/lib/server/db/organization/conversation-flow.schema.ts | 7bcc45f5d5510b032aa814ebbc80b8fc6fe5f6248fff725218356f59af895060 |

The 0021 snapshot SHA-256 is `7a6fd6a1c96928239bd40b29e7a06e264f9cf68c24fc39fcb68a5e63c25b9e40`. Candidate bytes equal the committed `b865449219fe04c546650c62bf36c90fb40041e2` object and the current Root predecessor file. Its id matches 0022 prevId. This is a computed committed-baseline binding, not an invented historical Root capture. Author document hashes: finish-16-17-22-schema-embed.md `7286d73fe5ef9457a50afdbd2824c9af0694c98a4131373d362a427aeb724dc5`; fix-16-17-22-retired-route-tests.md `62220c7cc33b069f0dcee80036b111dbdda55f7b34a46451bf620d3faef57a92`.

## Narrow completion: exactly the five remaining gaps

### 1. Existing composite FK-target uniqueness — MATCH

Both targets exist in the 0021 snapshot's uniqueConstraints, not its indexes collection:

| Target / existing technical constraint | Exact ordered key | Current TS | Predecessor/current proof |
| --- | --- | --- | --- |
| analysis_result / analysis_result_tenant_id_uidx | organization_id, conversation_id, id | A:758; unique; organizationId, conversationId, id | 0021 and 0022 definitions equal; entire analysisResults pgTable definition byte-equal to committed baseline |
| conversation_flow_card / conversation_flow_card_tenant_id_uidx | organization_id, conversation_id, id | src/lib/server/db/organization/conversation-flow.schema.ts:57; unique; organizationId, conversationId, id | 0021 and 0022 definitions equal; whole TS file byte-equal to committed baseline |

Neither definition has a partial predicate or expression key. The evidence is the exact composite unique constraint, not global id uniqueness. A's whole file intentionally differs at the previously reviewed actor index; its analysisResults definition itself is unchanged. No PostgreSQL validity query was executed.

### 2. Complete predecessor removals / replacements — MATCH

The complete 0021→0022 scan of checkConstraints, uniqueConstraints, compositePrimaryKeys, indexes and foreignKeys is limited to conversation_embed_placement, conversation_report, conversation_exploratory_analysis_run, organization_event and new cluster_result_card_output. Exactly four old definitions are removed or changed; the new aggregate table has no predecessor. No other old constraint in these collections changes or disappears.

| Existing identifier | Snapshot delta | Direct DDL transition | Minimal TS before→after |
| --- | --- | --- | --- |
| conversation_embed_placement_conversation_name_uidx | removed unique constraint | DROP CONSTRAINT; no same-name ADD | old E:155 unique organizationId/conversationId/name; absent currently |
| conversation_embed_placement_name_check | same-name replacement | DROP CONSTRAINT + ADD CONSTRAINT | old E:192→current E:190 identifier location; old trimmed-length minimum 1 removed, upper bound 200 retained; both old and new full TS expression token sequences match their respective snapshots |
| conversation_exploratory_analysis_run_active_uidx | removed index | DROP INDEX; distinct actor-active replacement already reviewed | old A:372 organizationId/conversationId active-status index; absent currently; pending/dispatched/processing predicate retained in actor-scoped replacement |
| organization_event_event_type_check | same-name replacement | DROP CONSTRAINT + ADD CONSTRAINT | old V:147→current V:148 identifier location; both old/new full TS expression token sequences match respective snapshots; sole added allowlist action is conversation.report.presentation-updated |

The legacy description-like field is technically name: its conversation-scoped uniqueness and positive minimum trimmed length are removed. No separate description constraint was discovered in the complete touched-table delta. Stored origin_rules JSON, status, locator, channel, security-generation and disabled-at checks remain unchanged; existing placement FK definitions also remain unchanged. The conversation-mode authorization rule is an addition, not a silently removed old host/origin constraint. Existing target uniqueness is preserved. This is not a general migration-tail audit.

### 3. Literal-whitespace assurance — MATCH

A finite private lexical reader discards whitespace only between SQL tokens and preserves every single-quoted literal token exactly, including embedded JSON text and spaces. Simple quoted identifiers are unquoted to their exact case-preserving identifier; no casts, parentheses, operators or literal contents are removed. TS table-property substitutions resolve only owning table/column identifiers.

All seven already-reviewed checks match DDL↔TS↔snapshot as complete token sequences and as separate ordered literal-token sequences. Literal counts respectively: aggregate version 4; event allowlist 52; mode allowlist 2; conversation authorization 1; placement name 0; report name 0; output-card array check 1. The output_card_ids empty-array JSONB default also matches as a full token sequence, including its cast. Aggregate object/version/card literal contents were retained, not whitespace-normalized. No literal mismatch was found.

### 4. Full report-identity / payload typing — MATCH, dormant

The addition is not a report snapshot or an input accepting reportId/name/outputCardIds. It defines a required report subject-data container under OrganizationEventDataMap. Its visibility enums and boolean/count fields are the presentation-change metadata, not organization-authored name/output contents. OrganizationEventDetails at line 413 binds eventType to OrganizationEventDataMap indexed by that event type. OrganizationEventInput at line 420 carries organizationId as required string, conversationId as optional string and subjectId as optional string outside event data; subjectType uses OrganizationEventSubjectType. Thus the shared type does not itself require a conversation/report identity for this action. This optionality is an explicit existing-envelope limitation, not a claimed runtime invariant.

The report's stored id is text primary key (R:22), name nullable text (R:32), and outputCardIds is a nonnullable JSONB string array with default (R:33). A string subjectId is type-compatible with report id; no separate nullable reportId or name/output-card array identity type is introduced in the presentation payload. No Zod input validator or presentation mutation/producer is added by these type/metadata hunks.

The bounded existing owning file `src/lib/server/repositories/conversation-reports.ts` has zero occurrences of the presentation action. Its SHA-256 is `d12117f1c0d7999ef2797b15ce138f8b06a192acb9c116072fc29ed7911eae0b`. This supports treating the addition as dormant at that owning boundary, not asserting a global producer search or activated behavior. No client trust/authorization, report reader, worker, Python or UI activation is inferred from these schema/types. The earlier phrase “report identity” in the shape summary was imprecise and is corrected: actual identity belongs to the existing top-level envelope, with its documented optionality.

### 5. Predecessor snapshot hash — MATCH

Candidate 0021 snapshot bytes, committed baseline object bytes and current Root 0021 bytes compare equal with SHA-256 `7a6fd6a1c96928239bd40b29e7a06e264f9cf68c24fc39fcb68a5e63c25b9e40`. Its id matches 0022 prevId. The already-verified journal prefix was not rerun. No historical Root predecessor capture is asserted beyond the known committed-baseline/current-byte comparison.

The completion privately used `/tmp/juno-ddl-five-6142`; helpers were precreated mode 0600, directory mode 0700, captures created under umask 077. CLI stdout/stderr were redirected before execution, including parser failures. Only text parsing, hashing and read-only Git object reads with optional locks disabled were used. No completed eight-column/seven-check/index/PK/FK/export/action audit was repeated: the seven expression reads specifically close the prior literal-whitespace gap. No source, schema, index, runtime or authentication operation was performed.

## Limits / process

Migration not applied. No SQL, application modules, ORM queries, tests, builds, parser installation, network, DB, runtime, saved authentication/browser, provider, worker or queue operations were executed. Real-PG opt-ins and the previously reported 84 skipped ordinary-suite cases remain unexecuted by this reviewer. No runtime or policy activation certification, release approval, privacy-clean claim or stability claim is made. Prior process deviations remain OPEN; saved auth/browser byte equality was not established. Root frozen schema/migration bytes were read only; no regeneration, splitting or renumbering occurred.

Private helpers/captures reside outside the project under `/tmp/juno-ddl-review-34289`, created with restrictive umask and precreated helper permissions. All CLI stdout/stderr were redirected before execution. One early document-reading tool preview exposed existing review prose despite the technical-only public-output constraint; record this as a process deviation, not a privacy-clean result. No credentials/auth files were inspected. Only this assigned Root report was written. No other review report was overwritten.
