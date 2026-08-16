import { animate, stagger } from 'animejs';

const characterRevealDuration = 24;

function characterDelayFor(length: number) {
	return Math.max(4, Math.min(10, 800 / Math.max(length, 1)));
}

export function typeStatementCharacters(node: HTMLElement) {
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	const characters = Array.from(node.querySelectorAll<HTMLElement>('[data-statement-character]'));
	if (!characters.length) return;

	const animation = animate(characters, {
		opacity: { from: 0 },
		delay: stagger(characterDelayFor(characters.length)),
		duration: characterRevealDuration,
		ease: 'linear'
	});

	return {
		destroy() {
			animation.revert();
		}
	};
}
