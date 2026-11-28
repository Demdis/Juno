import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'svelte/server';
import InvitationsPanel, { invitationLink, resendMessage } from './invitations-panel.svelte';

vi.mock('./invitations.remote', () => ({
	createOrganizationInvitation: vi.fn(),
	cancelOrganizationInvitation: vi.fn(),
	resendOrganizationInvitation: vi.fn()
}));

const source = readFileSync(new URL('./invitations-panel.svelte', import.meta.url), 'utf8');

describe('invitation panel resend feedback (no browser/auth state)', () => {
	it('explains expiration and replacement without promising delivery or same-link renewal for expired rows', () => {
		const { body } = render(InvitationsPanel, {
			props: {
				organizationSlug: 'test',
				invitations: [
					{
						id: 'old',
						email: 'recipient@example.test',
						role: 'viewer',
						status: 'pending',
						expiresAt: new Date(0)
					}
				]
			}
		});
		const text = body.replace(/\s+/g, ' ');
		expect(text).toContain('Invitations expire after 48 hours.');
		expect(text).toContain('Email delivery is not confirmed; you can share the link manually.');
		expect(text).toContain(
			'expired invitation provides a replacement link; the old link stays expired.'
		);
		expect(text).toContain('expired');
		expect(text).toContain('Resend invitation');
		expect(text).not.toContain('Resend / renew');
		expect(body).toContain('href="/account/invitations/old"');
		expect(text).toContain('viewer');
	});

	it('makes the changed identity and manual new-link sharing explicit', () => {
		const message = resendMessage({
			outcome: 'replaced',
			invitationId: 'replacement',
			invitationPath: '/account/invitations/replacement'
		});
		expect(message).toContain('Replacement invitation ready. Use the new link below');
		expect(message).toContain('check its role in the list');
		expect(message).toContain('old expired link stays expired');
		expect(message).toContain('Email delivery is not confirmed');
		expect(message).toContain('share the new link manually');
		expect(message).not.toContain('same link still works');
	});

	it('distinguishes successful same-ID renewal without claiming email was sent', () => {
		const message = resendMessage({
			outcome: 'renewed',
			invitationId: 'same',
			invitationPath: '/account/invitations/same'
		});
		expect(message).toContain('renewed for another 48 hours');
		expect(message).toContain('same link still works');
		expect(message).toContain('Email delivery is not confirmed');
		expect(message).not.toContain('Replacement invitation');
	});

	it('wires canonical results, announced feedback and copy/manual links to the returned path, not the old row', () => {
		// Static wiring check supplements SSR/presentation tests without starting a browser.
		expect(source).toContain('refreshedInvitations = result.invitations');
		expect(source).toContain('resendResult = result');
		expect(source).toContain('message = resendMessage(result)');
		expect(source).toContain('<p role="status">{message}</p>');
		expect(source).toContain('href={invitationLink(resendResult.invitationId)}');
		expect(source).toContain('copyLink(resendResult!.invitationId)');
		expect(source).toContain('m.organization_invitations_copy_new()');
		expect(source).toContain('navigator.clipboard.writeText');
		expect(source).toContain('m.organization_invitations_copy_error()');
		expect(source).not.toContain('invalidateAll');
		expect(invitationLink('replacement')).toBe('/account/invitations/replacement');
		expect(invitationLink('//other.test/id?x=#fragment')).toBe(
			'/account/invitations/%2F%2Fother.test%2Fid%3Fx%3D%23fragment'
		);
		expect(invitationLink('already%encoded')).toBe('/account/invitations/already%25encoded');
	});
});
