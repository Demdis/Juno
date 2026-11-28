ALTER TABLE "organization_event" DROP CONSTRAINT "organization_event_subject_type_check";--> statement-breakpoint
ALTER TABLE "organization_event" ADD CONSTRAINT "organization_event_event_type_check" CHECK ("organization_event"."event_type" in (
				'member.role.updated',
				'conversation.access.granted',
				'conversation.access.updated',
				'conversation.access.revoked',
				'conversation.created',
				'conversation.settings.updated',
				'conversation.flow-card.created',
				'conversation.flow-card.updated',
				'conversation.flow-card.replaced',
				'conversation.flow-card.reordered',
				'conversation.flow-card.archived',
				'conversation.opened',
				'conversation.closed',
				'conversation.returned-to-draft',
				'conversation.archived',
				'source.created',
				'source.updated',
				'source.enabled',
				'source.disabled',
				'source.note.updated',
				'statement.submitted',
				'statement.translation.saved',
				'statement.translation.deleted',
				'statement.moderation.approved',
				'statement.moderation.rejected',
				'statement.moderation.reverted',
				'statement.reworded',
				'statement.archived'
			));--> statement-breakpoint
ALTER TABLE "organization_event" ADD CONSTRAINT "organization_event_subject_type_check" CHECK ("organization_event"."subject_type" in ('member', 'conversation', 'flow-card', 'source', 'statement'));--> statement-breakpoint
CREATE FUNCTION prevent_organization_event_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
	RAISE EXCEPTION 'organization_event is append-only';
END;
$$;--> statement-breakpoint
CREATE TRIGGER organization_event_append_only_trigger
BEFORE UPDATE OR DELETE ON "organization_event"
FOR EACH ROW EXECUTE FUNCTION prevent_organization_event_mutation();