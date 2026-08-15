INSERT OR IGNORE INTO organization_state (organization_id)
VALUES ('org_demo');

INSERT INTO conversation (
	id,
	organization_id,
	slug,
	title,
	description,
	access_mode,
	authentication_required,
	status,
	default_language,
	initial_vote_target
)
VALUES (
	'conversation_demo_media',
	'org_demo',
	'media-and-democracy',
	'Media and democracy',
	'Explore how communities can respond to misinformation and strengthen public trust.',
	'public_unlisted',
	0,
	'open',
	'en',
	8
)
ON CONFLICT (id) DO UPDATE SET
	title = excluded.title,
	description = excluded.description,
	status = excluded.status,
	updated_at = cast(unixepoch('subsecond') * 1000 as integer);

INSERT INTO statement (id, organization_id, conversation_id, body, status, position)
VALUES
	('demo_statement_01', 'org_demo', 'conversation_demo_media', 'Media literacy should be a core part of every school curriculum.', 'published', 0),
	('demo_statement_02', 'org_demo', 'conversation_demo_media', 'Public institutions should explain more clearly how important decisions are made.', 'published', 1),
	('demo_statement_03', 'org_demo', 'conversation_demo_media', 'Social media platforms should make their recommendation systems easier to understand.', 'published', 2),
	('demo_statement_04', 'org_demo', 'conversation_demo_media', 'Local journalism is essential infrastructure and deserves stronger public support.', 'published', 3),
	('demo_statement_05', 'org_demo', 'conversation_demo_media', 'People should encounter a wider range of political perspectives in their everyday media.', 'published', 4),
	('demo_statement_06', 'org_demo', 'conversation_demo_media', 'Fact-checking is most effective when it comes from organizations independent of government.', 'published', 5),
	('demo_statement_07', 'org_demo', 'conversation_demo_media', 'Political advertising online should disclose who paid for it and why a person was targeted.', 'published', 6),
	('demo_statement_08', 'org_demo', 'conversation_demo_media', 'Communities need more spaces where people with different views can speak constructively.', 'published', 7),
	('demo_statement_09', 'org_demo', 'conversation_demo_media', 'News organizations should publish corrections as prominently as the original story.', 'published', NULL),
	('demo_statement_10', 'org_demo', 'conversation_demo_media', 'Trust grows when residents can directly participate in local decisions.', 'published', NULL),
	('demo_statement_11', 'org_demo', 'conversation_demo_media', 'Independent public media should receive stable funding protected from political interference.', 'published', NULL),
	('demo_statement_12', 'org_demo', 'conversation_demo_media', 'News outlets should explain when artificial intelligence was used to produce a story.', 'published', NULL),
	('demo_statement_13', 'org_demo', 'conversation_demo_media', 'People should be able to see why a social platform recommended a political post to them.', 'published', NULL),
	('demo_statement_14', 'org_demo', 'conversation_demo_media', 'Local communities should have a say in how public information campaigns are designed.', 'published', NULL),
	('demo_statement_15', 'org_demo', 'conversation_demo_media', 'Journalists should spend more time reporting from communities outside major cities.', 'published', NULL),
	('demo_statement_16', 'org_demo', 'conversation_demo_media', 'Digital platforms should make it easier to distinguish verified reporting from opinion.', 'published', NULL)
ON CONFLICT (id) DO UPDATE SET
	body = excluded.body,
	status = excluded.status,
	position = excluded.position,
	updated_at = cast(unixepoch('subsecond') * 1000 as integer);

INSERT INTO conversation_flow_card (
	id,
	organization_id,
	conversation_id,
	kind,
	status,
	position,
	config
)
VALUES (
	'demo_cluster_result',
	'org_demo',
	'conversation_demo_media',
	'cluster-result',
	'active',
	8,
	json_object(
		'title', 'See where you fit in the conversation',
		'body', 'Your opinion group will appear here when conversation processing is connected.'
	)
)
ON CONFLICT (id) DO UPDATE SET
	status = excluded.status,
	position = excluded.position,
	config = excluded.config,
	updated_at = cast(unixepoch('subsecond') * 1000 as integer);
