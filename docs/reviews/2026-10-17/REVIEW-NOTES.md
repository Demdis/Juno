# Review method and reconciliation

## What was reviewed

- **R1:** all 1,321 transcript cues, plus a 35-snapshot two-minute contact sheet and 30 selected readable frames.
- **R2:** all 741 transcript cues, plus 43 one-minute contact-sheet snapshots and 15 selected readable frames.
- An independent reviewer read both complete transcripts for missed requests and reversals, then
  reviewed the actual final ticket drafts. The coordinator reconciled the primary and independent
  inventories, inspected selected evidence and applied the final fidelity corrections.

This is full **transcript** coverage and sampled **visual** coverage, not continuous playback of every
frame. No application behavior was reproduced on the current branch. Some apparent defects may
already be fixed or may be context misunderstandings; tickets say when verification is required.

## Coverage map

| Discussion themes                                                               | Ticket coverage                                                                   |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Account/organization discovery, invitations, scoped workspace, translations     | 01–04, 19                                                                         |
| Overview hierarchy, smaller cards, duplicate moderation, Slovak wording         | 05–06                                                                             |
| Analysis workflow, URL/configuration isolation, report save/list/edit           | 07–09                                                                             |
| Card output opt-in, input cohorts, consistent results and contextual detail     | 10–12                                                                             |
| Canonical special-card results, redundant Answers, opinion layout/moderation    | 13–14                                                                             |
| Settings repeated save and toast                                                | 15                                                                                |
| Iframe naming, exact domains, HTTPS, source/description/chooser                 | 16–17                                                                             |
| Source/channel/transport invariants and ambassador self-service                 | 18, 20                                                                            |
| Observer/moderator terminology and consent-based outsider onboarding            | 02–03, 19                                                                         |
| On-demand constrained ambassador report                                         | 21                                                                                |
| Redundant organization embed gate and real Ghost integration failure            | 22–23                                                                             |
| Reversals, rejected designs, deferred scoreboards/editing, unresolved fragments | [DECISIONS](DECISIONS.md), ticket open questions and chronological analyses below |

No-filter analysis uses the whole eligible authorized dataset. Input answer filters, output-card
inclusion and public/private report visibility remain distinct. History-dialog referent, snapshot/
refresh semantics, initial drilldown depth, iframe-only channel removal and ambassador listing
concerns are deliberately qualified rather than silently resolved.

## Detailed evidence registers

- [R1 complete primary inventory and timeline](working/recording-1-analysis.md)
- [R2 complete primary inventory and timeline](working/recording-2-analysis.md)
- [Independent cue-based audit](working/coverage-audit.md)
- Broad visual sheets: [R1](evidence/r1-contact-2minute.jpg),
  [R2 part 1](evidence/r2-overview-01.jpg), [part 2](evidence/r2-overview-02.jpg),
  [part 3](evidence/r2-overview-03.jpg).

Working candidate IDs are local research references; only the numbered files in `tickets/` are the
handoff task list. The chronological registers retain unclear fragments (such as R2 42:16–42:29),
non-task explanations and tentative design suggestions that do not justify committed implementation.

## Artifact checks

The handoff was checked for sequential ticket IDs, evidence and acceptance sections, existing local
file targets, transcript cue-anchor targets and in-range video seeks. Both original SRT checksums
and all 2,062 cue texts/timestamp ranges were preserved. The local viewer JavaScript was syntax-
checked and its recording/seek parameter fallbacks exercised. Source videos are ignored by Git.
Application tests are not evidence for this documentation-only task and were not run.
