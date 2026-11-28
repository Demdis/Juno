import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import EmailCard from './email-card.svelte';
import LongTextCard from './long-text-card.svelte';
import RatingCard from './rating-card.svelte';
import ShortTextCard from './short-text-card.svelte';
import SingleSelectCard from './single-select-card.svelte';

const onskip = () => {};

// Optional questions show Skip and Continue together. A duplicated view-transition-name makes
// `document.startViewTransition` throw InvalidStateError and drop the card animation.
const optionalCards = [
	[
		'short text',
		() => render(ShortTextCard, { prompt: 'Name?', label: 'Name', required: false, onskip })
	],
	[
		'long text',
		() => render(LongTextCard, { prompt: 'Story?', label: 'Story', required: false, onskip })
	],
	['email', () => render(EmailCard, { prompt: 'Email?', required: false, onskip })],
	[
		'rating',
		() => render(RatingCard, { prompt: 'Rate it', min: 0, max: 5, required: false, onskip })
	],
	[
		'single select',
		() =>
			render(SingleSelectCard, {
				prompt: 'Where?',
				options: [{ value: 'city', label: 'A city' }],
				required: false,
				onskip
			})
	]
] as const;

describe('optional question card transitions', () => {
	it.each(optionalCards)(
		'%s card gives Continue the unique primary transition',
		async (_, mount) => {
			await mount();
			const skip = page.getByRole('button', { name: 'Skip' });
			const next = page.getByRole('button', { name: 'Continue' });
			await expect.element(skip).toBeVisible();

			const names = [...document.querySelectorAll<HTMLElement>('*')]
				.map((element) => getComputedStyle(element).viewTransitionName)
				.filter((name) => name && name !== 'none');
			expect(new Set(names).size).toBe(names.length);
			expect(getComputedStyle(next.element()).viewTransitionName).toBe(
				'conversation-action-primary'
			);
			expect(next.element().hasAttribute('data-primary-action')).toBe(true);
			expect(skip.element().hasAttribute('data-primary-action')).toBe(false);
			// Chromium rejects `ready` with InvalidStateError when names collide.
			await expect(document.startViewTransition(() => {}).ready).resolves.toBeUndefined();
		}
	);
});
