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
