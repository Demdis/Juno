import { getTableConfig } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import {
	conversationEmbedHostOrigins,
	conversationEmbedHosts,
	conversationEmbedHostSubjectMappings,
	conversationEmbedPlacements,
	conversationEmbedPolicies,
	conversationEmbedResumeCredentials
} from './conversation-embeds.schema';

const names = (values: { name?: string }[]) => values.map(({ name }) => name);
const foreignKeyNames = (values: { getName: () => string }[]) =>
	values.map((foreignKey) => foreignKey.getName());

describe('conversation embed schema', () => {
	it('defaults historical placements to legacy authorization and permits repeated optional descriptions', () => {
		const placement = getTableConfig(conversationEmbedPlacements);
		const mode = placement.columns.find(({ name }) => name === 'authorization_mode');
		expect(mode?.default).toBe('legacy');
		expect(mode?.notNull).toBe(true);
		expect(names(placement.checks)).toContain(
			'conversation_embed_placement_authorization_mode_check'
		);
		expect(names(placement.checks)).toContain(
			'conversation_embed_placement_conversation_authorization_check'
		);
		expect(names(placement.uniqueConstraints)).not.toContain(
			'conversation_embed_placement_conversation_name_uidx'
		);
		expect(placement.columns.find(({ name }) => name === 'name')?.notNull).toBe(true);
	});
	it('keeps policy origin rules and placement narrowing rules as checked JSONB', () => {
		const policy = getTableConfig(conversationEmbedPolicies);
		const placement = getTableConfig(conversationEmbedPlacements);

		expect(policy.name).toBe('conversation_embed_policy');
		expect(names(policy.checks)).toContain('conversation_embed_policy_origin_rules_json_check');
		expect(names(placement.checks)).toContain(
			'conversation_embed_placement_origin_rules_json_check'
		);
		expect(placement.columns.find(({ name }) => name === 'host_id')?.notNull).toBe(false);
	});

	it('uses tenant-aware host, conversation, source and participant foreign keys', () => {
		const hostOrigin = getTableConfig(conversationEmbedHostOrigins);
		const placement = getTableConfig(conversationEmbedPlacements);
		const credential = getTableConfig(conversationEmbedResumeCredentials);
		const mapping = getTableConfig(conversationEmbedHostSubjectMappings);

		expect(foreignKeyNames(hostOrigin.foreignKeys)).toContain(
			'conversation_embed_host_origin_host_fk'
		);
		expect(foreignKeyNames(placement.foreignKeys)).toEqual(
			expect.arrayContaining([
				'conversation_embed_placement_conversation_fk',
				'conversation_embed_placement_host_fk',
				'conversation_embed_placement_source_fk'
			])
		);
		expect(foreignKeyNames(credential.foreignKeys)).toEqual(
			expect.arrayContaining([
				'conversation_embed_resume_credential_placement_fk',
				'conversation_embed_resume_credential_participant_fk'
			])
		);
		expect(foreignKeyNames(mapping.foreignKeys)).toEqual(
			expect.arrayContaining([
				'conversation_embed_host_subject_mapping_host_fk',
				'conversation_embed_host_subject_mapping_participant_fk'
			])
		);
	});

	it('makes origins, locators and credential digests unambiguous lookup keys', () => {
		const host = getTableConfig(conversationEmbedHosts);
		const hostOrigin = getTableConfig(conversationEmbedHostOrigins);
		const placement = getTableConfig(conversationEmbedPlacements);
		const credential = getTableConfig(conversationEmbedResumeCredentials);
		const mapping = getTableConfig(conversationEmbedHostSubjectMappings);

		expect(names(host.uniqueConstraints)).toContain('conversation_embed_host_organization_id_uidx');
		expect(names(hostOrigin.uniqueConstraints)).toContain(
			'conversation_embed_host_origin_organization_origin_uidx'
		);
		expect(names(placement.uniqueConstraints)).toContain(
			'conversation_embed_placement_locator_uidx'
		);
		expect(names(credential.uniqueConstraints)).toContain(
			'conversation_embed_resume_credential_hash_uidx'
		);
		expect(names(mapping.uniqueConstraints)).toContain(
			'conversation_embed_host_subject_mapping_digest_uidx'
		);
		expect(names(credential.checks)).toEqual(
			expect.arrayContaining([
				'conversation_embed_resume_credential_hash_check',
				'conversation_embed_resume_credential_expiry_check',
				'conversation_embed_resume_credential_revocation_check'
			])
		);
	});
});
