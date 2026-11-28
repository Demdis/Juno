-- Deterministic browser-only embed publishing fixtures for demo/media-and-democracy.
-- Production setup never reads this file; Playwright's global setup applies it after the normal seed.
INSERT INTO conversation_embed_policy (
	organization_id, mode, origin_rules, created_by_user_id, updated_by_user_id
)
VALUES (
	'org_demo', 'allowlist', '["http://allowed.localhost:4174"]'::jsonb, 'e2e-actor', 'e2e-actor'
)
ON CONFLICT (organization_id) DO UPDATE SET
	mode = excluded.mode,
	origin_rules = excluded.origin_rules,
	updated_by_user_id = excluded.updated_by_user_id,
	updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint;

INSERT INTO conversation_embed_host (
	id, organization_id, name, status, identity_mode, created_by_user_id, updated_by_user_id
)
VALUES (
	'e2e_embed_host', 'org_demo', 'Playwright exact host', 'active', 'host_provided', 'e2e-actor', 'e2e-actor'
)
ON CONFLICT (id) DO UPDATE SET
	name = excluded.name,
	status = excluded.status,
	identity_mode = excluded.identity_mode,
	updated_by_user_id = excluded.updated_by_user_id,
	updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint;

DELETE FROM conversation_embed_host_origin
WHERE organization_id = 'org_demo' AND host_id = 'e2e_embed_host';
INSERT INTO conversation_embed_host_origin (organization_id, host_id, origin)
VALUES ('org_demo', 'e2e_embed_host', 'http://allowed.localhost:4174');

INSERT INTO conversation_embed_placement (
	id, organization_id, conversation_id, host_id, name, locator, status, origin_rules,
	security_generation, created_by_user_id, updated_by_user_id, disabled_at
)
VALUES
	(
		'e2e_embed_exact_a', 'org_demo', 'conversation_demo_media', 'e2e_embed_host',
		'Playwright exact A', 'e2e_exact_placement_A_1234567890', 'active', NULL,
		1, 'e2e-actor', 'e2e-actor', NULL
	),
	(
		'e2e_embed_exact_b', 'org_demo', 'conversation_demo_media', 'e2e_embed_host',
		'Playwright exact B', 'e2e_exact_placement_B_1234567890', 'active', NULL,
		1, 'e2e-actor', 'e2e-actor', NULL
	),
	(
		'e2e_embed_policy', 'org_demo', 'conversation_demo_media', NULL,
		'Playwright policy placement', 'e2e_policy_placement_1234567890', 'active', NULL,
		1, 'e2e-actor', 'e2e-actor', NULL
	)
ON CONFLICT (id) DO UPDATE SET
	host_id = excluded.host_id,
	locator = excluded.locator,
	status = excluded.status,
	origin_rules = excluded.origin_rules,
	security_generation = excluded.security_generation,
	updated_by_user_id = excluded.updated_by_user_id,
	updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint,
	disabled_at = NULL;
