INSERT INTO organization_state (organization_id)
VALUES ('org_demo')
ON CONFLICT (organization_id) DO NOTHING;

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
	additional_languages,
	initial_vote_target
)
VALUES (
	'conversation_demo_media',
	'org_demo',
	'media-and-democracy',
	'Media and democracy',
	'Internal demonstration conversation for testing the participant voting experience.',
	'public_unlisted',
	false,
	'open',
	'en',
	'[]'::jsonb,
	8
)
ON CONFLICT (id) DO UPDATE SET
	title = excluded.title,
	description = excluded.description,
	status = excluded.status,
	default_language = excluded.default_language,
	additional_languages = excluded.additional_languages,
	updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint;

DELETE FROM conversation_surface_content
WHERE conversation_id = 'conversation_demo_media' AND language <> 'en';

INSERT INTO conversation_surface_content (
	organization_id,
	conversation_id,
	surface,
	language,
	header_markdown,
	footer_markdown
)
VALUES (
	'org_demo',
	'conversation_demo_media',
	'voting',
	'en',
	'### Before you begin

Consider each statement on its own merits. You can skip any statement you do not wish to answer.',
	'Your responses are saved as you go. Thank you for contributing to this conversation.'
)
ON CONFLICT (organization_id, conversation_id, surface, language) DO UPDATE SET
	header_markdown = excluded.header_markdown,
	footer_markdown = excluded.footer_markdown;

INSERT INTO statement (
	id,
	organization_id,
	conversation_id,
	body,
	author_name,
	author_avatar_url,
	status,
	position
)
VALUES
	('demo_statement_01', 'org_demo', 'conversation_demo_media', 'Media literacy should be a core part of every school curriculum.', NULL, NULL, 'published', 0),
	('demo_statement_02', 'org_demo', 'conversation_demo_media', 'Public institutions should explain more clearly how important decisions are made.', 'Priya Shah', 'https://api.dicebear.com/9.x/avataaars/svg?seed=Priya', 'published', 1),
	('demo_statement_03', 'org_demo', 'conversation_demo_media', 'Social media platforms should make their recommendation systems easier to understand.', 'Mateo Silva', NULL, 'published', 2),
	('demo_statement_04', 'org_demo', 'conversation_demo_media', 'Local journalism is essential infrastructure and deserves stronger public support.', NULL, NULL, 'published', 3),
	('demo_statement_05', 'org_demo', 'conversation_demo_media', 'People should encounter a wider range of political perspectives in their everyday media.', 'Aisha Rahman', 'https://api.dicebear.com/9.x/avataaars/svg?seed=Aisha', 'published', 4),
	('demo_statement_06', 'org_demo', 'conversation_demo_media', 'Fact-checking is most effective when it comes from organizations independent of government.', 'Daniel Kim', NULL, 'published', 5),
	('demo_statement_07', 'org_demo', 'conversation_demo_media', 'Political advertising online should disclose who paid for it and why a person was targeted.', 'Sam Okafor', 'https://api.dicebear.com/9.x/avataaars/svg?seed=Sam', 'published', 6),
	('demo_statement_08', 'org_demo', 'conversation_demo_media', 'Communities need more spaces where people with different views can speak constructively.', NULL, NULL, 'published', 7),
	('demo_statement_09', 'org_demo', 'conversation_demo_media', 'News organizations should publish corrections as prominently as the original story.', 'Elena Rossi', NULL, 'published', NULL),
	('demo_statement_10', 'org_demo', 'conversation_demo_media', 'Trust grows when residents can directly participate in local decisions.', 'Noor Haddad', 'https://api.dicebear.com/9.x/avataaars/svg?seed=Noor', 'published', NULL),
	('demo_statement_11', 'org_demo', 'conversation_demo_media', 'Independent public media should receive stable funding protected from political interference.', NULL, NULL, 'published', NULL),
	('demo_statement_12', 'org_demo', 'conversation_demo_media', 'News outlets should explain when artificial intelligence was used to produce a story.', 'Maya Chen', NULL, 'published', NULL),
	('demo_statement_13', 'org_demo', 'conversation_demo_media', 'People should be able to see why a social platform recommended a political post to them.', 'Luca Bianchi', 'https://api.dicebear.com/9.x/avataaars/svg?seed=Luca', 'published', NULL),
	('demo_statement_14', 'org_demo', 'conversation_demo_media', 'Local communities should have a say in how public information campaigns are designed.', NULL, NULL, 'published', NULL),
	('demo_statement_15', 'org_demo', 'conversation_demo_media', 'Journalists should spend more time reporting from communities outside major cities.', 'Hana Park', NULL, 'published', NULL),
	('demo_statement_16', 'org_demo', 'conversation_demo_media', 'Digital platforms should make it easier to distinguish verified reporting from opinion.', 'Omar Aziz', 'https://api.dicebear.com/9.x/avataaars/svg?seed=Omar', 'published', NULL)
ON CONFLICT (id) DO UPDATE SET
	body = excluded.body,
	author_name = excluded.author_name,
	author_avatar_url = excluded.author_avatar_url,
	status = excluded.status,
	position = excluded.position,
	updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint;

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
	jsonb_build_object(
		'title', 'See where you fit in the conversation',
		'body', 'Your opinion group will appear here when conversation processing is connected.'
	)
)
ON CONFLICT (id) DO UPDATE SET
	status = excluded.status,
	position = excluded.position,
	config = excluded.config,
	updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint;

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
	'conversation_demo_multilingual',
	'org_demo',
	'multilingual-public-life',
	'Public life across languages',
	'Explore shared public life while switching each statement between English, Spanish, and Czech.',
	'public_unlisted',
	false,
	'open',
	'en',
	16
)
ON CONFLICT (id) DO UPDATE SET
	title = excluded.title,
	description = excluded.description,
	status = excluded.status,
	default_language = excluded.default_language,
	initial_vote_target = excluded.initial_vote_target,
	updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint;

INSERT INTO statement (
	id,
	organization_id,
	conversation_id,
	body,
	author_name,
	author_avatar_url,
	status,
	position
)
VALUES
	('multilingual_statement_01', 'org_demo', 'conversation_demo_multilingual', 'Public services should be understandable and accessible to everyone.', 'Sofia Martín', 'https://api.dicebear.com/9.x/avataaars/svg?seed=Sofia', 'published', 0),
	('multilingual_statement_02', 'org_demo', 'conversation_demo_multilingual', 'Local decisions improve when residents can participate in their preferred language.', NULL, NULL, 'published', 1),
	('multilingual_statement_03', 'org_demo', 'conversation_demo_multilingual', 'Schools should help students communicate across cultural and linguistic differences.', 'Eliška Nováková', 'https://api.dicebear.com/9.x/avataaars/svg?seed=Eliska', 'published', 2),
	('multilingual_statement_04', 'org_demo', 'conversation_demo_multilingual', 'Important public information should be translated before an emergency happens.', 'Tomáš Dvořák', NULL, 'published', 3),
	('multilingual_statement_05', 'org_demo', 'conversation_demo_multilingual', 'Community events are stronger when newcomers can contribute without language barriers.', NULL, NULL, 'published', 4),
	('multilingual_statement_06', 'org_demo', 'conversation_demo_multilingual', 'Technology should support human translators rather than replace them entirely.', 'Lucía Torres', 'https://api.dicebear.com/9.x/avataaars/svg?seed=Lucia', 'published', 5),
	('multilingual_statement_07', 'org_demo', 'conversation_demo_multilingual', 'Libraries should offer more books and services in the languages spoken locally.', 'Nina Petrova', NULL, 'published', 6),
	('multilingual_statement_08', 'org_demo', 'conversation_demo_multilingual', 'People should not need an interpreter to understand their basic rights.', NULL, NULL, 'published', 7),
	('multilingual_statement_09', 'org_demo', 'conversation_demo_multilingual', 'Public meetings should make space for contributions in more than one language.', 'Carlos Mendoza', 'https://api.dicebear.com/9.x/avataaars/svg?seed=Carlos', 'published', 8),
	('multilingual_statement_10', 'org_demo', 'conversation_demo_multilingual', 'Learning a local language should be encouraged without devaluing a person’s first language.', 'Klára Veselá', NULL, 'published', 9),
	('multilingual_statement_11', 'org_demo', 'conversation_demo_multilingual', 'Healthcare information should always be available in the languages patients understand best.', NULL, NULL, 'published', 10),
	('multilingual_statement_12', 'org_demo', 'conversation_demo_multilingual', 'Multilingual signs make public spaces more welcoming rather than more confusing.', 'Diego Ruiz', 'https://api.dicebear.com/9.x/avataaars/svg?seed=Diego', 'published', 11),
	('multilingual_statement_13', 'org_demo', 'conversation_demo_multilingual', 'Employers should value multilingual communication as a professional skill.', 'Tereza Malá', NULL, 'published', 12),
	('multilingual_statement_14', 'org_demo', 'conversation_demo_multilingual', 'Children benefit when schools respect the languages they speak at home.', NULL, NULL, 'published', 13),
	('multilingual_statement_15', 'org_demo', 'conversation_demo_multilingual', 'Government websites should be tested by people who use their translated versions.', 'Ana García', 'https://api.dicebear.com/9.x/avataaars/svg?seed=Ana', 'published', 14),
	('multilingual_statement_16', 'org_demo', 'conversation_demo_multilingual', 'Language differences can strengthen public debate when everyone has a fair chance to participate.', 'Jakub Horák', NULL, 'published', 15)
ON CONFLICT (id) DO UPDATE SET
	body = excluded.body,
	author_name = excluded.author_name,
	author_avatar_url = excluded.author_avatar_url,
	status = excluded.status,
	position = excluded.position,
	updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint;

INSERT INTO statement_translation (
	id,
	organization_id,
	conversation_id,
	statement_id,
	language,
	label,
	body
)
VALUES
	('translation_multi_01_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_01', 'es', 'Español', 'Los servicios públicos deberían ser comprensibles y accesibles para todas las personas.'),
	('translation_multi_01_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_01', 'cs', 'Čeština', 'Veřejné služby by měly být srozumitelné a dostupné všem.'),
	('translation_multi_02_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_02', 'es', 'Español', 'Las decisiones locales mejoran cuando los residentes pueden participar en su idioma preferido.'),
	('translation_multi_02_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_02', 'cs', 'Čeština', 'Místní rozhodování se zlepšuje, když se obyvatelé mohou zapojit ve svém preferovaném jazyce.'),
	('translation_multi_03_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_03', 'es', 'Español', 'Las escuelas deberían ayudar al alumnado a comunicarse entre diferencias culturales y lingüísticas.'),
	('translation_multi_03_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_03', 'cs', 'Čeština', 'Školy by měly studentům pomáhat komunikovat napříč kulturními a jazykovými rozdíly.'),
	('translation_multi_04_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_04', 'es', 'Español', 'La información pública importante debería traducirse antes de que ocurra una emergencia.'),
	('translation_multi_04_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_04', 'cs', 'Čeština', 'Důležité veřejné informace by měly být přeloženy ještě před vznikem mimořádné události.'),
	('translation_multi_05_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_05', 'es', 'Español', 'Los eventos comunitarios son más sólidos cuando las personas recién llegadas pueden contribuir sin barreras lingüísticas.'),
	('translation_multi_05_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_05', 'cs', 'Čeština', 'Komunitní akce jsou silnější, když se nově příchozí mohou zapojit bez jazykových bariér.'),
	('translation_multi_06_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_06', 'es', 'Español', 'La tecnología debería apoyar a los traductores humanos en lugar de reemplazarlos por completo.'),
	('translation_multi_06_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_06', 'cs', 'Čeština', 'Technologie by měla lidské překladatele podporovat, nikoli je zcela nahrazovat.'),
	('translation_multi_07_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_07', 'es', 'Español', 'Las bibliotecas deberían ofrecer más libros y servicios en los idiomas que se hablan localmente.'),
	('translation_multi_07_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_07', 'cs', 'Čeština', 'Knihovny by měly nabízet více knih a služeb v jazycích používaných v místě.'),
	('translation_multi_08_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_08', 'es', 'Español', 'Las personas no deberían necesitar un intérprete para comprender sus derechos básicos.'),
	('translation_multi_08_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_08', 'cs', 'Čeština', 'Lidé by neměli potřebovat tlumočníka, aby porozuměli svým základním právům.'),
	('translation_multi_09_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_09', 'es', 'Español', 'Las reuniones públicas deberían permitir contribuciones en más de un idioma.'),
	('translation_multi_09_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_09', 'cs', 'Čeština', 'Veřejná setkání by měla umožnit příspěvky ve více než jednom jazyce.'),
	('translation_multi_10_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_10', 'es', 'Español', 'Se debería fomentar el aprendizaje del idioma local sin menospreciar la lengua materna de una persona.'),
	('translation_multi_10_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_10', 'cs', 'Čeština', 'Učení místního jazyka by mělo být podporováno bez znevažování mateřského jazyka člověka.'),
	('translation_multi_11_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_11', 'es', 'Español', 'La información sanitaria debería estar siempre disponible en los idiomas que los pacientes comprenden mejor.'),
	('translation_multi_11_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_11', 'cs', 'Čeština', 'Zdravotní informace by měly být vždy dostupné v jazycích, kterým pacienti nejlépe rozumějí.'),
	('translation_multi_12_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_12', 'es', 'Español', 'Los letreros multilingües hacen que los espacios públicos sean más acogedores, no más confusos.'),
	('translation_multi_12_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_12', 'cs', 'Čeština', 'Vícejazyčné nápisy činí veřejné prostory přívětivějšími, nikoli nepřehlednějšími.'),
	('translation_multi_13_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_13', 'es', 'Español', 'Los empleadores deberían valorar la comunicación multilingüe como una habilidad profesional.'),
	('translation_multi_13_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_13', 'cs', 'Čeština', 'Zaměstnavatelé by měli oceňovat vícejazyčnou komunikaci jako profesní dovednost.'),
	('translation_multi_14_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_14', 'es', 'Español', 'Los niños se benefician cuando las escuelas respetan los idiomas que hablan en casa.'),
	('translation_multi_14_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_14', 'cs', 'Čeština', 'Dětem prospívá, když školy respektují jazyky, kterými mluví doma.'),
	('translation_multi_15_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_15', 'es', 'Español', 'Los sitios web gubernamentales deberían ser probados por personas que utilizan sus versiones traducidas.'),
	('translation_multi_15_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_15', 'cs', 'Čeština', 'Vládní weby by měli testovat lidé, kteří používají jejich přeložené verze.'),
	('translation_multi_16_es', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_16', 'es', 'Español', 'Las diferencias lingüísticas pueden fortalecer el debate público cuando todos tienen una oportunidad justa de participar.'),
	('translation_multi_16_cs', 'org_demo', 'conversation_demo_multilingual', 'multilingual_statement_16', 'cs', 'Čeština', 'Jazykové rozdíly mohou posílit veřejnou debatu, pokud má každý spravedlivou možnost se zapojit.')
ON CONFLICT (id) DO UPDATE SET
	language = excluded.language,
	label = excluded.label,
	body = excluded.body;

-- Full voting-flow showcase: sixteen statements plus every custom flow-card kind.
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
	'conversation_demo_showcase',
	'org_demo',
	'complete-voting-showcase',
	'How should our city grow?',
	'A complete test discussion with sixteen statements and every custom participant card.',
	'public_unlisted',
	false,
	'open',
	'en',
	8
)
ON CONFLICT (id) DO UPDATE SET
	title = excluded.title,
	description = excluded.description,
	status = excluded.status,
	default_language = excluded.default_language,
	initial_vote_target = excluded.initial_vote_target,
	updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint;

INSERT INTO statement (
	id,
	organization_id,
	conversation_id,
	body,
	author_name,
	author_avatar_url,
	status,
	position
)
VALUES
	('showcase_statement_01', 'org_demo', 'conversation_demo_showcase', 'New housing should be concentrated near reliable public transport.', 'Maya Chen', 'https://api.dicebear.com/9.x/avataaars/svg?seed=ShowcaseMaya', 'published', 2),
	('showcase_statement_02', 'org_demo', 'conversation_demo_showcase', 'Every neighbourhood should have a safe public space within a short walk.', NULL, NULL, 'published', 3),
	('showcase_statement_03', 'org_demo', 'conversation_demo_showcase', 'The city should prioritize protected cycling routes over additional car lanes.', 'Jon Bell', NULL, 'published', 4),
	('showcase_statement_04', 'org_demo', 'conversation_demo_showcase', 'Large development projects should contribute directly to local schools and clinics.', 'Amara Okafor', 'https://api.dicebear.com/9.x/avataaars/svg?seed=ShowcaseAmara', 'published', 5),
	('showcase_statement_05', 'org_demo', 'conversation_demo_showcase', 'Historic buildings should be adapted for new uses rather than demolished.', NULL, NULL, 'published', 6),
	('showcase_statement_06', 'org_demo', 'conversation_demo_showcase', 'Residents should have more influence over how their local streets are redesigned.', 'Pavel Novák', NULL, 'published', 7),
	('showcase_statement_07', 'org_demo', 'conversation_demo_showcase', 'Affordable homes should be required in every major residential development.', 'Leila Haddad', 'https://api.dicebear.com/9.x/avataaars/svg?seed=ShowcaseLeila', 'published', 8),
	('showcase_statement_08', 'org_demo', 'conversation_demo_showcase', 'Public transport should remain frequent even on routes that are not profitable.', NULL, NULL, 'published', 9),
	('showcase_statement_09', 'org_demo', 'conversation_demo_showcase', 'More city land should be reserved for trees, wetlands, and urban wildlife.', 'Sofia Martín', 'https://api.dicebear.com/9.x/avataaars/svg?seed=ShowcaseSofia', 'published', 16),
	('showcase_statement_10', 'org_demo', 'conversation_demo_showcase', 'Small independent businesses deserve protection from rapidly rising commercial rents.', 'Ethan Brooks', NULL, 'published', 17),
	('showcase_statement_11', 'org_demo', 'conversation_demo_showcase', 'Night-time services should be considered essential city infrastructure.', NULL, NULL, 'published', 18),
	('showcase_statement_12', 'org_demo', 'conversation_demo_showcase', 'Construction projects should publish clear targets for reducing carbon emissions.', 'Ana García', 'https://api.dicebear.com/9.x/avataaars/svg?seed=ShowcaseAna', 'published', 19),
	('showcase_statement_13', 'org_demo', 'conversation_demo_showcase', 'Empty buildings should be brought back into use before the city expands outward.', 'Daniel Kim', NULL, 'published', 20),
	('showcase_statement_14', 'org_demo', 'conversation_demo_showcase', 'Public spaces should be designed with children, older adults, and disabled people from the start.', NULL, NULL, 'published', 21),
	('showcase_statement_15', 'org_demo', 'conversation_demo_showcase', 'The city should publish simple evidence showing whether major planning decisions worked.', 'Nadia Rahman', 'https://api.dicebear.com/9.x/avataaars/svg?seed=ShowcaseNadia', 'published', 22),
	('showcase_statement_16', 'org_demo', 'conversation_demo_showcase', 'Neighbourhood plans should balance city-wide needs with the priorities of existing residents.', 'Luca Bianchi', NULL, 'published', 23)
ON CONFLICT (id) DO UPDATE SET
	body = excluded.body,
	author_name = excluded.author_name,
	author_avatar_url = excluded.author_avatar_url,
	status = excluded.status,
	position = excluded.position,
	updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint;

INSERT INTO conversation_flow_card (
	id,
	organization_id,
	conversation_id,
	kind,
	status,
	position,
	config
)
VALUES
	(
		'showcase_text',
		'org_demo',
		'conversation_demo_showcase',
		'text',
		'active',
		0,
		jsonb_build_object(
			'title', 'Help shape the future of our city',
			'body', 'You will respond to sixteen community statements and a few short questions. There are no right or wrong answers.'
		)
	),
	(
		'showcase_single_select',
		'org_demo',
		'conversation_demo_showcase',
		'single-select',
		'active',
		1,
		jsonb_build_object(
			'prompt', 'Which part of the city do you know best?',
			'options', jsonb_build_array(
				jsonb_build_object('value', 'centre', 'label', 'City centre'),
				jsonb_build_object('value', 'inner', 'label', 'Inner neighbourhoods'),
				jsonb_build_object('value', 'outer', 'label', 'Outer neighbourhoods'),
				jsonb_build_object('value', 'region', 'label', 'Wider region')
			),
			'required', true
		)
	),
	(
		'showcase_multiple_select',
		'org_demo',
		'conversation_demo_showcase',
		'multiple-select',
		'active',
		10,
		jsonb_build_object(
			'prompt', 'Which topics matter most to you?',
			'options', jsonb_build_array(
				jsonb_build_object('value', 'housing', 'label', 'Housing'),
				jsonb_build_object('value', 'transport', 'label', 'Transport'),
				jsonb_build_object('value', 'nature', 'label', 'Nature and climate'),
				jsonb_build_object('value', 'services', 'label', 'Public services'),
				jsonb_build_object('value', 'economy', 'label', 'Local economy')
			),
			'required', true,
			'maxSelections', 3
		)
	),
	(
		'showcase_short_text',
		'org_demo',
		'conversation_demo_showcase',
		'short-text',
		'active',
		11,
		jsonb_build_object(
			'prompt', 'Describe your neighbourhood in one phrase.',
			'label', 'Your phrase',
			'placeholder', 'For example: lively and well connected',
			'hint', 'Keep it brief—we will use this only to understand the discussion context.',
			'maxLength', 120,
			'required', false
		)
	),
	(
		'showcase_cluster_result',
		'org_demo',
		'conversation_demo_showcase',
		'cluster-result',
		'active',
		12,
		jsonb_build_object(
			'title', 'You share priorities with practical city builders',
			'body', 'This is a preview of where your first eight responses place you. Continue to refine the result.'
		)
	),
	(
		'showcase_long_text',
		'org_demo',
		'conversation_demo_showcase',
		'long-text',
		'active',
		13,
		jsonb_build_object(
			'prompt', 'What is one change that would most improve daily life in your area?',
			'label', 'Your idea',
			'placeholder', 'Tell us what should change and why…',
			'hint', 'A few sentences are plenty.',
			'maxLength', 1000,
			'required', true
		)
	),
	(
		'showcase_email',
		'org_demo',
		'conversation_demo_showcase',
		'email',
		'active',
		14,
		jsonb_build_object(
			'prompt', 'Would you like to receive a summary of this discussion?',
			'label', 'Email address',
			'placeholder', 'you@example.com',
			'required', false
		)
	),
	(
		'showcase_consent',
		'org_demo',
		'conversation_demo_showcase',
		'consent',
		'active',
		15,
		jsonb_build_object(
			'prompt', 'Before you continue',
			'description', 'Your responses may be combined with others and shown as anonymous discussion results.',
			'consentLabel', 'I understand how my responses will be used.',
			'helpText', 'Your individual voting record will not be displayed publicly.'
		)
	),
	(
		'showcase_rating',
		'org_demo',
		'conversation_demo_showcase',
		'rating',
		'active',
		16,
		jsonb_build_object(
			'prompt', 'How important is this issue to you personally?',
			'ratingType', 'stars',
			'min', 0,
			'max', 5,
			'lowLabel', 'Not at all',
			'highLabel', 'Extremely',
			'required', false
		)
	)
ON CONFLICT (id) DO UPDATE SET
	kind = excluded.kind,
	status = excluded.status,
	position = excluded.position,
	config = excluded.config,
	updated_at = floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
