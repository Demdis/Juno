# Product decisions and validation register

**Status:** Planning
**Last updated:** 2026-08-14

This document records product behavior that must remain visible while Juno is implemented. It is
not a substitute for automated tests or technical architecture. A feature remains **planned** until
its implementation and the listed validation have been completed.

## Identity, organizations, and participation

**Status:** Schema implemented; lifecycle services and UI planned

- Better Auth owns global users, including authenticated anonymous users.
- A user may be a member of multiple organizations and have different roles in each.
- Organization ACL roles are `owner`, `admin`, `editor`, `analyst`, and `participant` initially.
- Roles describe privileges; administrators and participants are not separate kinds of user.
- A participant is a durable, organization-scoped voting identity linked to an organization
  membership. It is reused across conversations in that organization but never across
  organizations.
- A participant is created lazily when an organization member first participates.
- Removing a membership detaches its participant without deleting votes. Rejoining creates a new
  participant unless a future explicit recovery operation says otherwise.
- Anonymous Better Auth users and participant memberships are created on first participation, not
  on a public page view.

## Organization registration and provisioning

**Status:** Application and platform-review workflow implemented; validation pending

Creating a user account does not create an organization. Organization registration is a separate
application reviewed manually by a platform operator:

1. The applicant creates or signs in to a normal Better Auth account.
2. If Better Auth's platform ACL grants their account the default-deny
   `organizationApplication:create` permission through the `organizationApplicant` role, they may
   submit an organization registration request. No accounts receive this role by default.
3. A platform operator verifies the applicant and explicitly approves or rejects the request.
4. Approval creates the Better Auth organization and its initial `owner` membership, then provisions
   the corresponding `organization_state` in `ORG_DB`.
5. The approval and resulting resource IDs are recorded in the control audit log.

Do not expose Better Auth's direct organization-creation endpoint to users. Provisioning spans both
databases and must be idempotent so a partial failure can be resumed without creating duplicate
organizations or owners. An applicant may have only one unapproved request; they may delete their
own pending, rejected, or failed request, but not a request being provisioned or already approved.

### Required validation

- [ ] Ordinary and anonymous users cannot create organizations directly.
- [ ] Submitting an application does not grant membership or create organization product state.
- [ ] Only an authorized platform operator can approve or reject applications.
- [ ] Approval creates exactly one organization, owner membership, and organization-state row.
- [ ] Retrying a partially completed approval does not duplicate any records.
- [ ] Rejection grants no access and retains the review audit trail.

## Linking anonymous activity to an account

**Status:** Planned; requires UX validation

### Merge policy

Linking must support both new and existing destination accounts. For each organization:

1. If the destination has no membership, transfer the anonymous membership and participant.
2. If the destination is a member but has no participant, attach the anonymous participant to that
   membership.
3. If both identities have participants, keep the destination account's participant as canonical
   and merge the anonymous participant into it.
4. Preserve all non-overlapping anonymous votes.
5. Where both participants voted on the same statement, keep the destination account's vote and
   record the anonymous vote as invalid with reason `account_merge`. Votes are never deleted.
6. Preserve the destination membership's roles. Anonymous linking must never grant or combine
   elevated privileges.
7. Advance the affected data versions and schedule fresh clustering for every conversation whose
   effective votes changed.

### Required confirmation experience

When the destination account already has participation history, linking is a pending operation and
must not be applied silently.

After authenticating the destination account, show a review screen that explains:

- which organizations contain activity to merge;
- how many conversations and votes will be added;
- how many statement-level duplicates were found;
- that the destination account's vote wins each duplicate;
- that superseded anonymous votes remain retained for audit but no longer count; and
- that the operation cannot be automatically separated after confirmation.

The screen must offer explicit **Merge activity** and **Cancel** actions. Do not ask the user to
resolve individual vote conflicts. A merge with no existing destination participation may complete
as a normal account upgrade without the conflict review screen.

Better Auth's automatic anonymous-user deletion must remain disabled while a link is pending. The
anonymous identity may be cleaned up only after every organization merge completes successfully.
The operation must be durable and idempotent so an interrupted request can resume safely.

### Required validation

- [ ] Anonymous activity links to a newly created account without changing participant or vote IDs.
- [ ] A destination membership with no participant adopts the anonymous participant.
- [ ] Non-overlapping histories are combined without invalidating votes.
- [ ] For the same statement, the destination vote remains effective and the anonymous vote gets
      one auditable `account_merge` invalidation.
- [ ] The review screen reports organizations, conversations, added votes, and duplicates correctly.
- [ ] Cancelling the review makes no membership, participant, vote-validity, or ACL changes.
- [ ] Retrying confirmation cannot duplicate merges, invalidations, or clustering requests.
- [ ] Linking across multiple organizations applies the policy independently to each organization.
- [ ] Existing destination roles are preserved and anonymous linking cannot elevate privileges.
- [ ] The anonymous user is not deleted when any part of the merge fails.
- [ ] A completed merge causes affected clustering inputs to contain one effective participant vote
      per statement and schedules recomputation.
- [ ] The participant's conversation history contains the union of both identities after merging.

## Immutable voting

**Status:** Schema implemented; vote write and merge services planned

- Accepted votes are immutable and use semantic values `agree`, `disagree`, or `skip`.
- A participant has at most one accepted vote per statement before identity merging.
- Identity linking does not delete conflicting votes; a separate invalidation record determines
  which vote remains effective.
- Absence of a vote means unseen. An explicit `skip` is permanent like the other vote values.
- Conversations maintain a monotonic vote-data version. Participant merges must also version the
  identity resolution used by clustering so previous results remain reproducible.

## Deferred decisions

These do not block the first organization, conversation, participant, and voting implementation:

- imported participants that exist before account creation;
- organization-configurable dynamic roles;
- anonymous-account and detached-participant retention periods;
- explicit recovery of participation after removal and rejoining;
- multilingual conversation and statement tables; and
- participant metadata conflict handling during account merges.
