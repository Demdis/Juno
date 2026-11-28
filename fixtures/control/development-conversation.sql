INSERT INTO organization (id, name, slug, created_at)
VALUES (
	'org_demo',
	'Juno Demo',
	'demo',
	floor(extract(epoch from clock_timestamp()) * 1000)::bigint
)
ON CONFLICT (id) DO UPDATE SET
	name = excluded.name,
	slug = excluded.slug;

-- Local-only identities: use /__dev/users, not a shared password, to sign in.
INSERT INTO "user" (id, name, email, email_verified, role)
VALUES
	('user_demo_admin', 'Juno Demo Admin', 'admin@juno.test', true, 'platformAdmin'),
	('user_demo_participant', 'Juno Demo Participant', 'participant@juno.test', true, 'user')
ON CONFLICT (id) DO NOTHING;

INSERT INTO member (id, organization_id, user_id, role, created_at)
VALUES
	('member_demo_admin', 'org_demo', 'user_demo_admin', 'owner',
		floor(extract(epoch from clock_timestamp()) * 1000)::bigint),
	('member_demo_participant', 'org_demo', 'user_demo_participant', 'participant',
		floor(extract(epoch from clock_timestamp()) * 1000)::bigint)
ON CONFLICT (organization_id, user_id) DO NOTHING;
