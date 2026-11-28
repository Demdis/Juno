import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'svelte/compiler';
import { describe, expect, it } from 'vitest';
import * as m from '$lib/paraglide/messages';
import type { Locale } from '$lib/paraglide/runtime';

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const source = (path: string) => readFileSync(resolve(root, path), 'utf8');
const settings = JSON.parse(source('project.inlang/settings.json')) as {
	baseLocale: string;
	locales: string[];
};
const messages = (locale: string) =>
	({
		...JSON.parse(source(`messages/account/${locale}.json`)),
		...JSON.parse(source(`messages/account-organization-applications/${locale}.json`))
	}) as Record<string, string>;
const base = messages(settings.baseLocale);
const components = [
	'src/routes/(account)/account/+page.svelte',
	'src/routes/(account)/+layout.svelte',
	'src/routes/(account)/account/settings/+page.svelte',
	'src/lib/components/account-sidebar.svelte',
	'src/routes/(account)/account/organization-applications/+page.svelte',
	'src/routes/(account)/account/organizations/new/+page.svelte'
];

describe('bounded account localization', () => {
	it.each(settings.locales)('keeps account keys and placeholders complete in %s', (locale) => {
		const translated = messages(locale);
		expect(Object.keys(translated).sort()).toEqual(Object.keys(base).sort());
		for (const [key, value] of Object.entries(base)) {
			expect(translated[key].trim(), key).not.toBe('');
			expect([...translated[key].matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()).toEqual(
				[...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
			);
		}
	});

	it.each(components)('compiles %s and uses registered account messages', (path) => {
		const text = source(path);
		expect(() =>
			compile(text, { filename: resolve(root, path), generate: 'server' })
		).not.toThrow();
		for (const [, key] of text.matchAll(/m\.(account_\w+)\(/g)) {
			expect(base, key).toHaveProperty(key);
		}
	});

	it('renders compiled discovery, profile and history copy in every locale', () => {
		for (const locale of settings.locales) {
			const options = { locale: locale as Locale };
			const translated = messages(locale);
			expect(m.account_organizations_title({}, options)).toBe(
				translated.account_organizations_title
			);
			expect(m.account_open_workspace({}, options)).toBe(translated.account_open_workspace);
			expect(m.account_member_no_workspace({}, options)).toBe(
				translated.account_member_no_workspace
			);
			expect(m.account_profile_picture({}, options)).toBe(translated.account_profile_picture);
			expect(m.account_history_empty({}, options)).toBe(translated.account_history_empty);
			expect(m.account_error_avatar_type_invalid({}, options)).toBe(
				translated.account_error_avatar_type_invalid
			);
			if (locale !== settings.baseLocale) {
				expect(translated.account_open_workspace).not.toBe(base.account_open_workspace);
				expect(translated.account_member_no_workspace).not.toBe(base.account_member_no_workspace);
			}
		}
	});

	it('keeps canonical discovery destinations and capability gates intact', () => {
		const text = source(components[0]);
		expect(text).toContain('href={resolve(organization.destination)}');
		expect(text).toContain('{#if organization.destination}');
		expect(text).toContain('{m.account_member_no_workspace()}');
		expect(text).toContain('{#if data.canCreateOrganizationApplication}');
		expect(text).not.toContain('>Member · No workspace access<');
	});

	it('keeps server validation codes stable and translates at the profile presentation boundary', () => {
		const server = source('src/routes/(account)/account/settings/+page.server.ts');
		const page = source(components[2]);
		const errors = {
			'name-required': 'account_error_name_required',
			'name-too-long': 'account_error_name_too_long',
			'avatar-required': 'account_error_avatar_required',
			'avatar-too-large': 'account_error_avatar_too_large',
			'avatar-type-invalid': 'account_error_avatar_type_invalid',
			'avatar-action-invalid': 'account_error_avatar_action_invalid'
		};
		for (const [code, key] of Object.entries(errors)) {
			expect(server).toContain(`error: '${code}' as const`);
			expect(page).toContain(`case '${code}':\n\t\t\t\treturn m.${key}();`);
		}
		expect(page).toContain('label={m.account_profile_picture()}');
		expect(page).toContain('{m.account_settings_saved()}');
	});
});
