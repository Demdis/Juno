import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import postgres from 'postgres';

const root = resolve(import.meta.dirname, '..');
const orgId = 'org_demdis';
const dblinkConn = 'dbname=themis_old user=juno password=juno';
const defaultDump = '/Users/beowulf/Desktop/themis-old-backup.dump';

const parseEnvFile = (path: string) => {
	const values: Record<string, string> = {};
	for (const line of readFileSync(path, 'utf8').split('\n')) {
		const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
		if (!match) continue;
		values[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
	}
	return values;
};

const loadDevVars = () => {
	const env: Record<string, string> = { ...process.env } as Record<string, string>;
	try {
		for (const [key, value] of Object.entries(parseEnvFile(resolve(root, '.dev.vars')))) {
			env[key] ??= value;
		}
	} catch {
		// optional
	}
	return env;
};

const run = (command: string, args: string[], env: NodeJS.ProcessEnv) =>
	new Promise<void>((resolvePromise, reject) => {
		const child = spawn(command, args, { cwd: root, env, stdio: 'inherit' });
		child.on('exit', (code) => {
			if (code === 0) resolvePromise();
			else reject(new Error(`${command} ${args.join(' ')} exited with ${code}`));
		});
	});

const adminUrlFrom = (url: string) => url.replace(/\/[^/]+(?:\?.*)?$/, '/postgres');

const restoreDump = async (env: Record<string, string>) => {
	const dump = env.THEMIS_DUMP ?? defaultDump;
	const controlUrl = env.CONTROL_DATABASE_URL ?? 'postgres://juno:juno@127.0.0.1:5432/juno_control';
	const admin = postgres(adminUrlFrom(controlUrl), { prepare: false, max: 1 });
	try {
		await admin.unsafe('DROP DATABASE IF EXISTS themis_old WITH (FORCE)');
		await admin.unsafe('CREATE DATABASE themis_old OWNER juno');
	} finally {
		await admin.end();
	}
	await run(
		'pg_restore',
		[
			'--no-owner',
			'--no-acl',
			'-h',
			'127.0.0.1',
			'-p',
			'5432',
			'-U',
			'juno',
			'-d',
			'themis_old',
			dump
		],
		{ ...env, PGPASSWORD: env.PGPASSWORD ?? 'juno' }
	);
};

const ingest = async (env: Record<string, string>) => {
	const controlUrl = env.CONTROL_DATABASE_URL ?? 'postgres://juno:juno@127.0.0.1:5432/juno_control';
	const organizationUrl =
		env.ORGANIZATION_DATABASE_URL ?? 'postgres://juno:juno@127.0.0.1:5432/juno_organization';
	const control = postgres(controlUrl, { prepare: false, max: 1 });
	const org = postgres(organizationUrl, { prepare: false, max: 1, idle_timeout: 0 });
	const themisUrl = controlUrl.replace(/\/juno_control(?:\?.*)?$/, '/themis_old');
	const themis = postgres(themisUrl, { prepare: false, max: 1 });

	try {
		const [{ n }] = await themis<{ n: number }[]>`select count(*)::int as n from conversations`;
		if (!n) throw new Error('themis_old is empty. Run `pnpm db:ingest:themis restore` first.');
		await org.unsafe('create extension if not exists dblink');
		await org.unsafe('set statement_timeout = 0');

		const tables = await org<{ tablename: string }[]>`
			select tablename from pg_tables where schemaname = 'public' order by tablename
		`;
		console.log(`Truncating ${tables.length} organization tables`);
		await org.unsafe(
			`truncate table ${tables.map((row) => `"${row.tablename}"`).join(', ')} restart identity cascade`
		);

		const toMs = (value: Date | string | number) => new Date(value).getTime();
		const [orgRow] = await themis<{ name: string; created_at: Date }[]>`
			select name, created_at from organizations order by id limit 1
		`;
		if (!orgRow) throw new Error('themis_old has no organizations');
		const themisUsers = await themis<
			{
				id: number;
				name: string;
				email: string;
				created_at: Date;
			}[]
		>`select id, name, email, created_at from users where valid_till is null`;
		const memberships = await themis<{ user_id: number; created_at: Date }[]>`
			select user_id, created_at from user_organizations
		`;

		await control.begin(async (tx) => {
			await tx`delete from member`;
			await tx`delete from invitation`;
			await tx`delete from organization_domain`;
			await tx`delete from organization_registration_request`;
			await tx`delete from organization`;
			await tx`
				insert into organization (id, name, slug, created_at)
				values (
					${orgId},
					${orgRow.name},
					'demdis',
					${toMs(orgRow.created_at)}
				)
			`;
			for (const user of themisUsers) {
				await tx`
					insert into "user" (id, name, email, email_verified, created_at, updated_at, banned, is_anonymous)
					values (
						${`themis_user_${user.id}`},
						${user.name},
						${user.email},
						true,
						${toMs(user.created_at)},
						${toMs(user.created_at)},
						false,
						false
					)
					on conflict (email) do nothing
				`;
			}
			for (const membership of memberships) {
				const themisUser = themisUsers.find((user) => user.id === membership.user_id);
				if (!themisUser) continue;
				const [resolved] = await tx<{ id: string }[]>`
					select id from "user" where email = ${themisUser.email} limit 1
				`;
				if (!resolved) continue;
				await tx`
					insert into member (id, organization_id, user_id, role, created_at)
					values (
						${`themis_member_${membership.user_id}`},
						${orgId},
						${resolved.id},
						${membership.user_id === 1 ? 'owner' : 'moderator'},
						${toMs(membership.created_at)}
					)
				`;
			}
		});

		console.log('Inserting organization state, sources, conversations, participants, statements');
		await org`
			insert into organization_state (organization_id, participant_version, created_at, updated_at)
			values (${orgId}, 0, ${Date.now()}, ${Date.now()})
		`;

		await org.unsafe(`
			insert into organization_source (
				id, organization_id, name, slug, status, note, created_at, updated_at
			)
			select
				'themis_source_' || s.id::text,
				'${orgId}',
				s.name,
				'themis-source-' || s.id::text,
				case when s.is_active then 'active' else 'disabled' end,
				s.note,
				(extract(epoch from s.created_at) * 1000)::bigint,
				(extract(epoch from s.updated_at) * 1000)::bigint
			from dblink('${dblinkConn}', $q$
				select s.id, s.name, s.note, s.valid_till is null as is_active,
					s.created_at, s.updated_at
				from sources s
				where s.valid_till is null
					or s.id in (
						select st.source_id
						from statements st
						join conversations c on c.id = st.conversation_id and c.valid_till is null
						where st.valid_till is null and st.source_id is not null
						union
						select v.source_id
						from votes v
						join conversations c on c.id = v.conversation_id and c.valid_till is null
						where v.cancelled_at is null and v.source_id is not null
						union
						select p.source_id
						from participants p
						where p.valid_till is null and p.source_id is not null
							and (
								exists (
									select 1 from statements st
									join conversations c
										on c.id = st.conversation_id and c.valid_till is null
									where st.valid_till is null
										and st.created_by_participant_id = p.id
								)
								or exists (
									select 1 from votes v
									join conversations c
										on c.id = v.conversation_id and c.valid_till is null
									where v.cancelled_at is null
										and v.voted_by_participant_id = p.id
								)
							)
					)
			$q$) as s(
				id int, name text, note text, is_active boolean,
				created_at timestamp, updated_at timestamp
			)
		`);

		await org.unsafe(`
			insert into conversation (
				id, organization_id, slug, title, description, markdown_header, markdown_footer,
				access_mode, authentication_required, participant_statements_enabled,
				pending_statements_visible, status, default_language, additional_languages,
				initial_vote_target, vote_version, analysis_input_version, created_at, updated_at
			)
			select
				'themis_c_' || c.id::text,
				'${orgId}',
				c.slug,
				c.name,
				null,
				nullif(c.vote_description, ''),
				nullif(c.vote_footer, ''),
				case when c.state = 'PUBLIC' then 'public_listed' else 'public_unlisted' end,
				false,
				true,
				true,
				case c.state when 'PUBLIC' then 'open' when 'DRAFT' then 'draft' else 'closed' end,
				coalesce(lang.default_language, 'sk'),
				coalesce(lang.additional, '[]'::jsonb),
				coalesce(c.statement_congratuation_number, 10),
				0,
				0,
				(extract(epoch from c.created_at) * 1000)::bigint,
				(extract(epoch from c.updated_at) * 1000)::bigint
			from dblink('${dblinkConn}', $q$
				select id, name, slug, state::text, vote_description, vote_footer,
					statement_congratuation_number, created_at, updated_at
				from conversations
				where valid_till is null
			$q$) as c(
				id int, name text, slug text, state text, vote_description text, vote_footer text,
				statement_congratuation_number int, created_at timestamp, updated_at timestamp
			)
			left join lateral (
				select
					(
						select s.language_code
						from dblink('${dblinkConn}', format($q$
							select language_code, count(*) as n
							from statements
							where conversation_id = %s
							group by 1
							order by n desc, language_code
							limit 1
						$q$, c.id)) as s(language_code text, n int)
					) as default_language,
					coalesce((
						select jsonb_agg(x.language_code order by x.language_code)
						from dblink('${dblinkConn}', format($q$
							select language_code from conversation_languages
							where conversation_id = %s and valid_till is null
						$q$, c.id)) as x(language_code text)
						where x.language_code is distinct from (
							select s.language_code
							from dblink('${dblinkConn}', format($q$
								select language_code, count(*) as n
								from statements
								where conversation_id = %s
								group by 1
								order by n desc, language_code
								limit 1
							$q$, c.id)) as s(language_code text, n int)
						)
					), '[]'::jsonb) as additional
			) lang on true
		`);

		await org.unsafe(`
			insert into conversation_surface_content (
				organization_id, conversation_id, surface, language, header_markdown, footer_markdown
			)
			select
				'${orgId}',
				'themis_c_' || c.id::text,
				'voting',
				coalesce(conv.default_language, 'sk'),
				nullif(c.vote_description, ''),
				nullif(c.vote_footer, '')
			from dblink('${dblinkConn}', $q$
				select id, vote_description, vote_footer
				from conversations
				where valid_till is null
					and (coalesce(vote_description, '') <> '' or coalesce(vote_footer, '') <> '')
			$q$) as c(id int, vote_description text, vote_footer text)
			join conversation conv on conv.id = 'themis_c_' || c.id::text
		`);

		await org.unsafe(`
			insert into participant (id, organization_id, member_id, status, created_at, linked_at)
			select
				'themis_p_' || p.id::text,
				'${orgId}',
				case when u.user_id is not null then 'themis_member_' || u.user_id::text else null end,
				case when u.user_id is not null then 'active' else 'anonymous' end,
				(extract(epoch from p.created_at) * 1000)::bigint,
				case when u.user_id is not null then (extract(epoch from p.created_at) * 1000)::bigint else null end
			from dblink('${dblinkConn}', $q$
				select id, created_at from participants where valid_till is null
			$q$) as p(id int, created_at timestamp)
			left join dblink('${dblinkConn}', $q$
				select id as user_id, participant_id from users where valid_till is null
			$q$) as u(user_id int, participant_id int)
				on u.participant_id = p.id
		`);

		await org.unsafe(`
			insert into statement (
				id, organization_id, conversation_id, participant_id, source_id, body, original_language,
				status, rejection_comment, rejection_type, moderated_by_user_id, moderated_at,
				position, number, created_at, updated_at
			)
			select
				'themis_s_' || s.id::text,
				'${orgId}',
				'themis_c_' || s.conversation_id::text,
				'themis_p_' || s.created_by_participant_id::text,
				case when s.source_id is not null then 'themis_source_' || s.source_id::text else null end,
				s.text,
				coalesce(nullif(s.language_code, ''), 'sk'),
				case s.moderation_state
					when 'APPROVED' then 'published'
					when 'REJECTED' then 'rejected'
					else 'draft'
				end,
				case when s.moderation_state = 'REJECTED'
					then 'Imported from Themis without a recorded reason.'
					else null end,
				case when s.moderation_state = 'REJECTED' then 'other' else null end,
				case when s.moderated_by_user_id is not null
					then 'themis_user_' || s.moderated_by_user_id::text
					else null end,
				case when s.moderation_state in ('APPROVED', 'REJECTED')
					then (extract(epoch from s.updated_at) * 1000)::bigint
					else null end,
				s.position,
				-- Stable display numbers follow Themis creation order within each conversation.
				row_number() over (partition by s.conversation_id order by s.created_at, s.id),
				(extract(epoch from s.created_at) * 1000)::bigint,
				(extract(epoch from s.updated_at) * 1000)::bigint
			from dblink('${dblinkConn}', $q$
				select s.id, s.conversation_id, s.created_by_participant_id, s.source_id, s.text,
					s.moderation_state::text, s.moderated_by_user_id, s.language_code,
					s.created_at, s.updated_at,
					null::int as position
				from statements s
				join conversations c on c.id = s.conversation_id and c.valid_till is null
				where s.valid_till is null
			$q$) as s(
				id int, conversation_id int, created_by_participant_id int, source_id int, text text,
				moderation_state text, moderated_by_user_id int, language_code text,
				created_at timestamp, updated_at timestamp, position int
			)
		`);

		await org.unsafe(`
			insert into statement_translation (
				id, organization_id, conversation_id, statement_id, language, label, body, created_at
			)
			select
				'themis_st_' || t.id::text,
				'${orgId}',
				st.conversation_id,
				st.id,
				t.language_code,
				left(coalesce(nullif(l.name, ''), t.language_code), 100),
				t.translated_text,
				(extract(epoch from t.created_at) * 1000)::bigint
			from dblink('${dblinkConn}', $q$
				select id, language_code, statement_id, translated_text, created_at
				from statement_translations
				where valid_till is null
			$q$) as t(id int, language_code text, statement_id int, translated_text text, created_at timestamp)
			join statement st on st.id = 'themis_s_' || t.statement_id::text
			left join dblink('${dblinkConn}', $q$
				select code, name from languages
			$q$) as l(code text, name text) on l.code = t.language_code
			where t.language_code is distinct from st.original_language
				and length(t.translated_text) > 0
		`);

		console.log('Inserting votes (this takes a bit)');
		await org.unsafe(`
			insert into vote (
				id, organization_id, conversation_id, participant_id, statement_id,
				value, vote_version, idempotency_key, cast_at
			)
			select
				'themis_v_' || v.id::text,
				'${orgId}',
				'themis_c_' || v.conversation_id::text,
				'themis_p_' || v.voted_by_participant_id::text,
				'themis_s_' || v.statement_id::text,
				case v.value when 'AGREE' then 'agree' when 'DISAGREE' then 'disagree' else 'skip' end,
				v.vote_version,
				'themis-vote-' || v.id::text,
				(extract(epoch from v.created_at) * 1000)::bigint
			from dblink('${dblinkConn}', $q$
				select id, conversation_id, statement_id, voted_by_participant_id, value::text,
					created_at,
					row_number() over (partition by conversation_id order by created_at, id) as vote_version
				from votes
				where cancelled_at is null
					and conversation_id in (select id from conversations where valid_till is null)
			$q$) as v(
				id int, conversation_id int, statement_id int, voted_by_participant_id int,
				value text, created_at timestamp, vote_version int
			)
		`);

		await org.unsafe(`
			insert into conversation_card_submission (
				id, organization_id, conversation_id, participant_id, subject_type, subject_id,
				answer_fingerprint, source_id, channel, submitted_at
			)
			select
				'themis-vote-' || v.id::text,
				'${orgId}',
				'themis_c_' || v.conversation_id::text,
				'themis_p_' || v.voted_by_participant_id::text,
				'statement',
				'themis_s_' || v.statement_id::text,
				case v.value
					when 'AGREE' then 'aa9c67dd999e24d03408a4ed73eccbb29fef59d9cc8e25f8b69da5c627783867'
					when 'DISAGREE' then 'fbb4c52bf1054941c7745bc2992904c2469995e7540fe98aa92acc04b008bd68'
					else 'a816877b4756db78d9f89e6d7772b69d2c7954b87ce0e01743da414b0df39a32'
				end,
				case when v.source_id is not null then 'themis_source_' || v.source_id::text else null end,
				null,
				(extract(epoch from v.created_at) * 1000)::bigint
			from dblink('${dblinkConn}', $q$
				select id, conversation_id, statement_id, voted_by_participant_id, value::text,
					source_id, created_at
				from votes
				where cancelled_at is null
					and conversation_id in (select id from conversations where valid_till is null)
			$q$) as v(
				id int, conversation_id int, statement_id int, voted_by_participant_id int,
				value text, source_id int, created_at timestamp
			)
		`);

		await org.unsafe(`
			insert into conversation_participant_attribution (
				organization_id, conversation_id, participant_id, source_id, channel,
				participant_created, first_entered_at
			)
			select
				'${orgId}',
				'themis_c_' || a.conversation_id::text,
				'themis_p_' || a.participant_id::text,
				case when a.source_id is not null then 'themis_source_' || a.source_id::text else null end,
				null,
				false,
				(extract(epoch from a.first_entered_at) * 1000)::bigint
			from dblink('${dblinkConn}', $q$
				with interactions as (
					select conversation_id, created_by_participant_id as participant_id, created_at
					from statements
					where valid_till is null
					union all
					select conversation_id, voted_by_participant_id as participant_id, created_at
					from votes
					where cancelled_at is null
				)
				select i.conversation_id, i.participant_id, p.source_id,
					min(i.created_at) as first_entered_at
				from interactions i
				join conversations c on c.id = i.conversation_id and c.valid_till is null
				join participants p on p.id = i.participant_id and p.valid_till is null
				group by i.conversation_id, i.participant_id, p.source_id
			$q$) as a(
				conversation_id int, participant_id int, source_id int, first_entered_at timestamp
			)
			join conversation c on c.id = 'themis_c_' || a.conversation_id::text
			join participant p on p.id = 'themis_p_' || a.participant_id::text
		`);

		await org.unsafe(`
			update conversation c
			set vote_version = coalesce(v.max_version, 0),
				analysis_input_version = coalesce(v.max_version, 0)
			from (
				select conversation_id, max(vote_version) as max_version
				from vote
				group by conversation_id
			) v
			where c.id = v.conversation_id
		`);

		// A non-null legacy threshold enables the cutover card. NULL disabled it; the
		// numeric Juno target remains populated but has no effect without an active card.
		await org.unsafe(`
			insert into conversation_flow_card (
				id, organization_id, conversation_id, kind, status, position, config, created_at, updated_at
			)
			select
				'themis_flow_cluster_' || legacy.id::text,
				c.organization_id,
				c.id,
				'cluster-result',
				'active',
				c.initial_vote_target,
				jsonb_build_object(
					'title', 'See where you fit in the conversation',
					'body', 'Your opinion group appears here after clustering.'
				),
				c.created_at,
				c.updated_at
			from dblink('${dblinkConn}', $q$
				select id from conversations
				where valid_till is null and statement_congratuation_number is not null
			$q$) as legacy(id int)
			join conversation c on c.id = 'themis_c_' || legacy.id::text
		`);

		console.log('Inserting latest clustering result per conversation');
		await org.unsafe(`
			insert into analysis_algorithm_version (
				id, kind, version, publication_generation, input_schema_version, output_schema_version,
				selection_strategy_version, worker_image_digest, configuration, configuration_sha256, created_at
			) values (
				'algorithm_clustering_2026-08-a',
				'clustering',
				'2026-08-a',
				1, 1, 1,
				'cluster-rank/v1',
				'sha256:themis-import',
				'{}'::jsonb,
				repeat('0', 64),
				${Date.now()}
			)
		`);

		await org.unsafe(`
			insert into analysis_job (
				id, organization_id, conversation_id, window_id, request_revision, analysis_input_version,
				source_vote_version, algorithm_version_id, publication_generation, status, started_at,
				completed_at, created_at, updated_at
			)
			select
				'themis_job_' || r.conversation_id::text,
				'${orgId}',
				'themis_c_' || r.conversation_id::text,
				'themis_window_' || r.conversation_id::text,
				1,
				coalesce(c.vote_version, 0),
				coalesce(c.vote_version, 0),
				'algorithm_clustering_2026-08-a',
				1,
				'succeeded',
				(extract(epoch from r.created_at) * 1000)::bigint,
				(extract(epoch from r.created_at) * 1000)::bigint,
				(extract(epoch from r.created_at) * 1000)::bigint,
				(extract(epoch from r.created_at) * 1000)::bigint
			from dblink('${dblinkConn}', $q$
				select distinct on (conversation_id)
					id, conversation_id, participant_count, participants_clustered, vote_count,
					statement_count, last_vote_at, created_at
				from clustering_results
				where valid_till is null
				order by conversation_id, created_at desc, id desc
			$q$) as r(
				id int, conversation_id int, participant_count int, participants_clustered int,
				vote_count int, statement_count int, last_vote_at timestamp, created_at timestamp
			)
			join conversation c on c.id = 'themis_c_' || r.conversation_id::text
		`);

		await org.unsafe(`
			insert into analysis_job_attempt (
				id, organization_id, conversation_id, job_id, attempt_number, status,
				fencing_token_sha256, lease_expires_at, claimed_at, heartbeat_at, completed_at
			)
			select
				'themis_attempt_' || replace(j.id, 'themis_job_', ''),
				j.organization_id,
				j.conversation_id,
				j.id,
				1,
				'succeeded',
				repeat('a', 64),
				j.completed_at,
				j.started_at,
				j.completed_at,
				j.completed_at
			from analysis_job j
		`);

		await org.unsafe(`
			insert into analysis_artifact (
				id, organization_id, conversation_id, job_id, attempt_id, kind, object_key,
				schema_version, media_type, content, byte_size, sha256, row_count, created_at, verified_at
			)
			select
				'themis_artifact_' || kind || '_' || replace(j.id, 'themis_job_', ''),
				j.organization_id,
				j.conversation_id,
				j.id,
				case when kind in ('input-data', 'input-manifest') then null
					else 'themis_attempt_' || replace(j.id, 'themis_job_', '') end,
				kind,
				'import/' || j.id || '/' || kind,
				1,
				'application/json',
				'{"imported":true}',
				16,
				repeat('b', 64),
				0,
				j.created_at,
				j.created_at
			from analysis_job j
			cross join (values
				('input-data'), ('input-manifest'), ('result-data'), ('result-manifest'), ('diagnostics')
			) as k(kind)
		`);

		await org.unsafe(`
			insert into analysis_result (
				id, organization_id, conversation_id, job_id, attempt_id, status,
				analysis_input_version, source_vote_version, algorithm_version_id, publication_generation,
				result_artifact_id, result_manifest_artifact_id,
				participant_count, participants_clustered, vote_count, statement_count, cluster_count,
				expected_cluster_projection_count, expected_participant_projection_count,
				expected_statement_projection_count, expected_cluster_statement_projection_count,
				last_vote_at, generated_at, validated_at, projection_verified_at, retention_class
			)
			select
				'themis_result_' || r.conversation_id::text,
				'${orgId}',
				'themis_c_' || r.conversation_id::text,
				'themis_job_' || r.conversation_id::text,
				'themis_attempt_' || r.conversation_id::text,
				'staging',
				coalesce(c.vote_version, 0),
				coalesce(c.vote_version, 0),
				'algorithm_clustering_2026-08-a',
				1,
				'themis_artifact_result-data_' || r.conversation_id::text,
				'themis_artifact_result-manifest_' || r.conversation_id::text,
				r.participant_count,
				r.participants_clustered,
				r.vote_count,
				r.statement_count,
				0, 0, 0, 0, 0,
				(extract(epoch from r.last_vote_at) * 1000)::bigint,
				(extract(epoch from r.created_at) * 1000)::bigint,
				(extract(epoch from r.created_at) * 1000)::bigint,
				null,
				'standard'
			from dblink('${dblinkConn}', $q$
				select distinct on (conversation_id)
					id, conversation_id, participant_count, participants_clustered, vote_count,
					statement_count, last_vote_at, created_at
				from clustering_results
				where valid_till is null
				order by conversation_id, created_at desc, id desc
			$q$) as r(
				id int, conversation_id int, participant_count int, participants_clustered int,
				vote_count int, statement_count int, last_vote_at timestamp, created_at timestamp
			)
			join conversation c on c.id = 'themis_c_' || r.conversation_id::text
		`);

		await org.unsafe(`
			insert into cluster_result_cluster (
				organization_id, conversation_id, result_id, cluster_id, label, summary,
				participant_count, center_x, center_y
			)
			select
				'${orgId}',
				'themis_c_' || cc.conversation_id::text,
				'themis_result_' || cc.conversation_id::text,
				'themis_cluster_' || cc.id::text,
				cc.name,
				null,
				cc.participant_count,
				cc.center_x,
				cc.center_y
			from dblink('${dblinkConn}', $q$
				with latest as (
					select distinct on (conversation_id) id, conversation_id
					from clustering_results
					where valid_till is null
					order by conversation_id, created_at desc, id desc
				)
				select cc.id, cc.conversation_id, cc.name, cc.participant_count, cc.center_x, cc.center_y
				from clustering_centers cc
				join latest l on l.id = cc.clustering_result_id
				where cc.valid_till is null
			$q$) as cc(
				id int, conversation_id int, name text, participant_count int,
				center_x double precision, center_y double precision
			)
			join analysis_result ar on ar.id = 'themis_result_' || cc.conversation_id::text
		`);

		await org.unsafe(`
			insert into cluster_result_participant (
				organization_id, conversation_id, result_id, participant_id, cluster_id, x, y
			)
			select
				'${orgId}',
				'themis_c_' || cp.conversation_id::text,
				'themis_result_' || cp.conversation_id::text,
				'themis_p_' || cp.participant_id::text,
				'themis_cluster_' || cp.clustering_center_id::text,
				cp.x,
				cp.y
			from dblink('${dblinkConn}', $q$
				with latest as (
					select distinct on (conversation_id) id, conversation_id
					from clustering_results
					where valid_till is null
					order by conversation_id, created_at desc, id desc
				)
				select cp.conversation_id, cp.participant_id, cp.clustering_center_id, cp.x, cp.y
				from clustered_participants cp
				join latest l on l.id = cp.clustering_result_id
				where cp.valid_till is null
			$q$) as cp(
				conversation_id int, participant_id int, clustering_center_id int,
				x double precision, y double precision
			)
			join participant p on p.id = 'themis_p_' || cp.participant_id::text
			join cluster_result_cluster cl
				on cl.result_id = 'themis_result_' || cp.conversation_id::text
				and cl.cluster_id = 'themis_cluster_' || cp.clustering_center_id::text
		`);

		await org.unsafe(`
			insert into cluster_result_statement (
				organization_id, conversation_id, result_id, statement_id,
				mean_agreement_percentage, consensus_points, polarization_measurement,
				consensus_rank, polarization_rank, global_selection_score, global_selection_rank
			)
			select
				'${orgId}',
				'themis_c_' || m.conversation_id::text,
				'themis_result_' || m.conversation_id::text,
				'themis_s_' || m.statement_id::text,
				least(1, greatest(0, m.mean_agreement_percentage)),
				m.consensus_points,
				greatest(0, m.polarization_measurement),
				m.consensus_rank,
				m.polarization_rank,
				m.consensus_points::double precision,
				m.global_rank
			from dblink('${dblinkConn}', $q$
				with latest as (
					select distinct on (conversation_id) id, conversation_id
					from clustering_results
					where valid_till is null
					order by conversation_id, created_at desc, id desc
				),
				metrics as (
					select scm.*,
						row_number() over (
							partition by scm.conversation_id
							order by scm.consensus_points desc, scm.statement_id
						) as consensus_rank,
						row_number() over (
							partition by scm.conversation_id
							order by scm.polarization_measurement desc, scm.statement_id
						) as polarization_rank,
						row_number() over (
							partition by scm.conversation_id
							order by scm.consensus_points desc, scm.statement_id
						) as global_rank
					from statement_conversation_metrics scm
					join latest l on l.id = scm.clustering_result_id
					where scm.valid_till is null
				)
				select conversation_id, statement_id, mean_agreement_percentage, consensus_points,
					polarization_measurement, consensus_rank, polarization_rank, global_rank
				from metrics
			$q$) as m(
				conversation_id int, statement_id int, mean_agreement_percentage double precision,
				consensus_points int, polarization_measurement double precision,
				consensus_rank int, polarization_rank int, global_rank int
			)
			join statement s on s.id = 'themis_s_' || m.statement_id::text
		`);

		await org.unsafe(`
			insert into cluster_result_cluster_statement (
				organization_id, conversation_id, result_id, cluster_id, statement_id,
				agreement_count, disagreement_count, skip_count, unseen_count,
				agreement_percentage, cluster_defining_pos_coefficient,
				cluster_defining_neg_coefficient, cluster_defining_skip_coefficient,
				selection_score, selection_rank
			)
			select
				'${orgId}',
				'themis_c_' || cs.conversation_id::text,
				'themis_result_' || cs.conversation_id::text,
				'themis_cluster_' || cs.clustering_center_id::text,
				'themis_s_' || cs.statement_id::text,
				cs.agreement_count,
				cs.disagreement_count,
				cs.skip_count,
				cs.unseen_count,
				least(1, greatest(0, cs.agreement_percentage)),
				cs.cluster_defining_pos_coefficient,
				cs.cluster_defining_neg_coefficient,
				cs.cluster_defining_skip_coefficient,
				cs.cluster_defining_pos_coefficient,
				cs.selection_rank
			from dblink('${dblinkConn}', $q$
				with latest as (
					select distinct on (conversation_id) id, conversation_id
					from clustering_results
					where valid_till is null
					order by conversation_id, created_at desc, id desc
				),
				rows as (
					select cs.*,
						row_number() over (
							partition by cs.clustering_center_id
							order by cs.cluster_defining_pos_coefficient desc, cs.statement_id
						) as selection_rank
					from clustered_statements cs
					join latest l on l.id = cs.clustering_result_id
					where cs.valid_till is null
				)
				select conversation_id, clustering_center_id, statement_id, agreement_count,
					disagreement_count, skip_count, unseen_count, agreement_percentage,
					cluster_defining_pos_coefficient, cluster_defining_neg_coefficient,
					cluster_defining_skip_coefficient, selection_rank
				from rows
			$q$) as cs(
				conversation_id int, clustering_center_id int, statement_id int,
				agreement_count int, disagreement_count int, skip_count int, unseen_count int,
				agreement_percentage double precision, cluster_defining_pos_coefficient double precision,
				cluster_defining_neg_coefficient double precision, cluster_defining_skip_coefficient double precision,
				selection_rank int
			)
			join statement s on s.id = 'themis_s_' || cs.statement_id::text
			join cluster_result_cluster cl
				on cl.result_id = 'themis_result_' || cs.conversation_id::text
				and cl.cluster_id = 'themis_cluster_' || cs.clustering_center_id::text
		`);

		await org.unsafe(`
			update analysis_result ar
			set
				cluster_count = coalesce(c.n, 0),
				expected_cluster_projection_count = coalesce(c.n, 0),
				expected_participant_projection_count = coalesce(p.n, 0),
				expected_statement_projection_count = coalesce(s.n, 0),
				expected_cluster_statement_projection_count = coalesce(cs.n, 0),
				status = 'ready',
				projection_verified_at = generated_at
			from (
				select result_id, count(*)::int as n from cluster_result_cluster group by 1
			) c
			full join (
				select result_id, count(*)::int as n from cluster_result_participant group by 1
			) p using (result_id)
			full join (
				select result_id, count(*)::int as n from cluster_result_statement group by 1
			) s using (result_id)
			full join (
				select result_id, count(*)::int as n from cluster_result_cluster_statement group by 1
			) cs using (result_id)
			where ar.id = coalesce(c.result_id, p.result_id, s.result_id, cs.result_id)
		`);

		await org.unsafe(`
			insert into conversation_analysis_publication (
				organization_id, conversation_id, active_result_id, revision, published_at, updated_at
			)
			select organization_id, conversation_id, id, 1, generated_at, generated_at
			from analysis_result
			where status = 'ready'
		`);

		await org.unsafe(`
			insert into conversation_analysis_request (
				organization_id, conversation_id, window_id, request_revision, status, reason,
				target_input_version, target_vote_version, desired_algorithm_version_id,
				publication_generation, last_completed_input_version, last_completed_at, updated_at
			)
			select
				c.organization_id,
				c.id,
				null,
				1,
				'idle',
				null,
				c.analysis_input_version,
				c.vote_version,
				'algorithm_clustering_2026-08-a',
				1,
				case when ar.id is not null then c.analysis_input_version else null end,
				ar.generated_at,
				c.updated_at
			from conversation c
			left join analysis_result ar on ar.conversation_id = c.id and ar.status = 'ready'
		`);

		await org.unsafe(`
			insert into conversation_cluster_state (
				organization_id, conversation_id, status, revision, target_vote_version,
				published_vote_version, started_at, completed_at, updated_at
			)
			select
				c.organization_id,
				c.id,
				case when ar.id is not null then 'ready' else 'unavailable' end,
				case when ar.id is not null then 1 else 0 end,
				c.vote_version,
				ar.source_vote_version,
				ar.generated_at,
				ar.generated_at,
				c.updated_at
			from conversation c
			left join analysis_result ar on ar.conversation_id = c.id and ar.status = 'ready'
		`);

		await org.unsafe(`
			insert into participant_cluster_assignment (
				id, organization_id, conversation_id, participant_id, vote_version, cluster_id,
				cluster_label, cluster_summary, participant_count, generated_at
			)
			select
				'themis_pca_' || replace(p.participant_id, 'themis_p_', '') || '_' || replace(p.conversation_id, 'themis_c_', ''),
				p.organization_id,
				p.conversation_id,
				p.participant_id,
				c.vote_version,
				p.cluster_id,
				cl.label,
				cl.summary,
				cl.participant_count,
				ar.generated_at
			from cluster_result_participant p
			join conversation c on c.id = p.conversation_id
			join cluster_result_cluster cl
				on cl.result_id = p.result_id and cl.cluster_id = p.cluster_id
			join analysis_result ar on ar.id = p.result_id
		`);

		const [reconciliation] = await org<
			{
				expected_sources: number;
				imported_sources: number;
				expected_active_sources: number;
				imported_active_sources: number;
				source_mismatches: number;
				expected_statements: number;
				expected_sourced_statements: number;
				imported_sourced_statements: number;
				statement_source_mismatches: number;
				expected_votes: number;
				imported_votes: number;
				imported_vote_receipts: number;
				expected_sourced_votes: number;
				imported_sourced_vote_receipts: number;
				vote_receipt_mismatches: number;
				expected_attributions: number;
				imported_attributions: number;
				attribution_mismatches: number;
				conversations: number;
				participants: number;
				statements: number;
				results: number;
			}[]
		>`
			with
			legacy_sources as (
				select * from dblink(${dblinkConn}::text, $q$
					select s.id, s.name, s.note, s.valid_till is null as is_active,
						s.created_at, s.updated_at
					from sources s
					where s.valid_till is null
						or s.id in (
							select st.source_id
							from statements st
							join conversations c on c.id = st.conversation_id and c.valid_till is null
							where st.valid_till is null and st.source_id is not null
							union
							select v.source_id
							from votes v
							join conversations c on c.id = v.conversation_id and c.valid_till is null
							where v.cancelled_at is null and v.source_id is not null
							union
							select p.source_id
							from participants p
							where p.valid_till is null and p.source_id is not null
								and (
									exists (
										select 1 from statements st
										join conversations c
											on c.id = st.conversation_id and c.valid_till is null
										where st.valid_till is null
											and st.created_by_participant_id = p.id
									)
									or exists (
										select 1 from votes v
										join conversations c
											on c.id = v.conversation_id and c.valid_till is null
										where v.cancelled_at is null
											and v.voted_by_participant_id = p.id
									)
								)
						)
				$q$) as s(
					id int, name text, note text, is_active boolean,
					created_at timestamp, updated_at timestamp
				)
			),
			legacy_statements as (
				select * from dblink(${dblinkConn}::text, $q$
					select s.id, s.source_id
					from statements s
					join conversations c on c.id = s.conversation_id and c.valid_till is null
					where s.valid_till is null
				$q$) as s(id int, source_id int)
			),
			legacy_votes as (
				select * from dblink(${dblinkConn}::text, $q$
					select v.id, v.conversation_id, v.statement_id, v.voted_by_participant_id,
						v.value::text, v.source_id, v.created_at
					from votes v
					where v.cancelled_at is null
						and v.conversation_id in (
							select id from conversations where valid_till is null
						)
				$q$) as v(
					id int, conversation_id int, statement_id int, voted_by_participant_id int,
					value text, source_id int, created_at timestamp
				)
			),
			legacy_attributions as (
				select * from dblink(${dblinkConn}::text, $q$
					with interactions as (
						select conversation_id, created_by_participant_id as participant_id, created_at
						from statements where valid_till is null
						union all
						select conversation_id, voted_by_participant_id as participant_id, created_at
						from votes where cancelled_at is null
					)
					select i.conversation_id, i.participant_id, p.source_id,
						min(i.created_at) as first_entered_at
					from interactions i
					join conversations c on c.id = i.conversation_id and c.valid_till is null
					join participants p on p.id = i.participant_id and p.valid_till is null
					group by i.conversation_id, i.participant_id, p.source_id
				$q$) as a(
					conversation_id int, participant_id int, source_id int, first_entered_at timestamp
				)
			)
			select
				(select count(*)::int from legacy_sources) as expected_sources,
				(select count(*)::int from organization_source where organization_id = ${orgId}::text) as imported_sources,
				(select count(*)::int from legacy_sources where is_active) as expected_active_sources,
				(select count(*)::int from organization_source
				 where organization_id = ${orgId}::text and status = 'active') as imported_active_sources,
				(select count(*)::int
				 from legacy_sources l
				 left join organization_source s
					on s.organization_id = ${orgId}::text and s.id = 'themis_source_' || l.id::text
				 where s.id is null
					or s.name is distinct from l.name
					or s.slug is distinct from 'themis-source-' || l.id::text
					or s.status is distinct from case when l.is_active then 'active' else 'disabled' end
					or s.note is distinct from l.note
					or s.created_at is distinct from (extract(epoch from l.created_at) * 1000)::bigint
					or s.updated_at is distinct from (extract(epoch from l.updated_at) * 1000)::bigint
				) as source_mismatches,
				(select count(*)::int from legacy_statements) as expected_statements,
				(select count(*)::int from legacy_statements where source_id is not null) as expected_sourced_statements,
				(select count(*)::int from statement where source_id is not null) as imported_sourced_statements,
				(select count(*)::int
				 from legacy_statements l
				 left join statement s on s.id = 'themis_s_' || l.id::text
				 where l.source_id is not null
					and s.source_id is distinct from 'themis_source_' || l.source_id::text
				) as statement_source_mismatches,
				(select count(*)::int from legacy_votes) as expected_votes,
				(select count(*)::int from vote) as imported_votes,
				(select count(*)::int from conversation_card_submission where subject_type = 'statement') as imported_vote_receipts,
				(select count(*)::int from legacy_votes where source_id is not null) as expected_sourced_votes,
				(select count(*)::int from conversation_card_submission
				 where subject_type = 'statement' and source_id is not null) as imported_sourced_vote_receipts,
				(select count(*)::int
				 from legacy_votes l
				 left join conversation_card_submission r on r.id = 'themis-vote-' || l.id::text
				 where r.organization_id is distinct from ${orgId}::text
					or r.conversation_id is distinct from 'themis_c_' || l.conversation_id::text
					or r.participant_id is distinct from 'themis_p_' || l.voted_by_participant_id::text
					or r.subject_type is distinct from 'statement'
					or r.subject_id is distinct from 'themis_s_' || l.statement_id::text
					or r.answer_fingerprint is distinct from case l.value
						when 'AGREE' then 'aa9c67dd999e24d03408a4ed73eccbb29fef59d9cc8e25f8b69da5c627783867'
						when 'DISAGREE' then 'fbb4c52bf1054941c7745bc2992904c2469995e7540fe98aa92acc04b008bd68'
						else 'a816877b4756db78d9f89e6d7772b69d2c7954b87ce0e01743da414b0df39a32'
					end
					or r.source_id is distinct from case when l.source_id is not null
						then 'themis_source_' || l.source_id::text else null end
					or r.channel is not null
					or r.submitted_at is distinct from (extract(epoch from l.created_at) * 1000)::bigint
				) as vote_receipt_mismatches,
				(select count(*)::int from legacy_attributions) as expected_attributions,
				(select count(*)::int from conversation_participant_attribution) as imported_attributions,
				(select count(*)::int
				 from legacy_attributions l
				 left join conversation_participant_attribution a
					on a.organization_id = ${orgId}::text
					and a.conversation_id = 'themis_c_' || l.conversation_id::text
					and a.participant_id = 'themis_p_' || l.participant_id::text
				 where a.source_id is distinct from case when l.source_id is not null
						then 'themis_source_' || l.source_id::text else null end
					or a.channel is not null
					or a.first_entered_at is distinct from
						(extract(epoch from l.first_entered_at) * 1000)::bigint
				) as attribution_mismatches,
				(select count(*)::int from conversation) as conversations,
				(select count(*)::int from participant) as participants,
				(select count(*)::int from statement) as statements,
				(select count(*)::int from analysis_result where status = 'ready') as results
		`;

		console.log(reconciliation);
		const failedReconciliation =
			reconciliation.expected_sources !== reconciliation.imported_sources ||
			reconciliation.expected_active_sources !== reconciliation.imported_active_sources ||
			reconciliation.source_mismatches !== 0 ||
			reconciliation.expected_statements !== reconciliation.statements ||
			reconciliation.expected_sourced_statements !== reconciliation.imported_sourced_statements ||
			reconciliation.statement_source_mismatches !== 0 ||
			reconciliation.expected_votes !== reconciliation.imported_votes ||
			reconciliation.expected_votes !== reconciliation.imported_vote_receipts ||
			reconciliation.expected_sourced_votes !== reconciliation.imported_sourced_vote_receipts ||
			reconciliation.vote_receipt_mismatches !== 0 ||
			reconciliation.expected_attributions !== reconciliation.imported_attributions ||
			reconciliation.attribution_mismatches !== 0;
		if (failedReconciliation) {
			throw new Error(`Themis provenance reconciliation failed: ${JSON.stringify(reconciliation)}`);
		}
	} finally {
		await Promise.all([control.end(), org.end(), themis.end()]);
	}
};

const env = loadDevVars();
const command = process.argv[2] ?? 'ingest';
if (command === 'restore') {
	await restoreDump(env);
} else if (command === 'ingest') {
	await ingest(env);
} else if (command === 'all') {
	await restoreDump(env);
	await ingest(env);
} else {
	throw new Error('Usage: tsx scripts/ingest-themis-dump.ts <restore|ingest|all>');
}
