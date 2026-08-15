INSERT INTO organization (id, name, slug, created_at)
VALUES (
	'org_demo',
	'Juno Demo',
	'demo',
	cast(unixepoch('subsecond') * 1000 as integer)
)
ON CONFLICT (id) DO UPDATE SET
	name = excluded.name,
	slug = excluded.slug;
