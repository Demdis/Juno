import { sql } from 'drizzle-orm';

/**
 * Shared read projection, not an authorization boundary. Callers authorize the trusted
 * organization/conversation before executing it. Votes stay immutable; identities follow
 * merge chains just as the analysis worker does. The surviving account's first touch wins,
 * including an explicit null source; historical aliases only fill a missing attribution.
 */
export const conversationParticipationCtes = (
	organizationId: string,
	conversationId: string,
	resultId?: string
) => sql`
with recursive conversation_votes as (
	select v.*, i.vote_id is not null as invalidated
	from vote v left join vote_invalidation i on i.vote_id = v.id
	where v.organization_id = ${organizationId} and v.conversation_id = ${conversationId}
), publication_members as (
	select c.participant_id, c.cluster_id
	from cluster_result_participant c
	where c.organization_id = ${organizationId} and c.conversation_id = ${conversationId}
		and c.result_id = ${
			resultId ??
			sql`(
			select active_result_id from conversation_analysis_publication
			where organization_id = ${organizationId} and conversation_id = ${conversationId}
		)`
		}
), conversation_attributions as (
	select * from conversation_participant_attribution
	where organization_id = ${organizationId} and conversation_id = ${conversationId}
), participant_chain as (
	select p.id as participant_id, p.id as canonical_id, p.merged_into_id
	from participant p
	where p.organization_id = ${organizationId} and p.id in (
		select participant_id from conversation_votes
		union select participant_id from publication_members
		union select participant_id from conversation_attributions
	)
	union
	select chain.participant_id, p.id, p.merged_into_id
	from participant_chain chain join participant p on p.id = chain.merged_into_id
		and p.organization_id = ${organizationId}
), participant_roots as (
	select participant_id, canonical_id from participant_chain where merged_into_id is null
), first_touch as (
	select distinct on (r.canonical_id) r.canonical_id, a.participant_id,
		a.source_id, a.participant_created, a.first_entered_at
	from participant_roots r join conversation_attributions a on a.participant_id = r.participant_id
	order by r.canonical_id, (a.participant_id = r.canonical_id) desc,
		a.first_entered_at, a.participant_id
), valid_votes as (
	select v.*, r.canonical_id from conversation_votes v
	join participant_roots r on r.participant_id = v.participant_id
	where not v.invalidated
), published_participants as (
	select c.*, r.canonical_id from publication_members c
	join participant_roots r on r.participant_id = c.participant_id
), conversation_people as (
	select distinct canonical_id from participant_roots
)
`;
