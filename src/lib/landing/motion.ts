import { getLocale } from '$lib/paraglide/runtime';

export const formatNumber = (value: number) => new Intl.NumberFormat(getLocale()).format(value);

export const formatPercent = (value: number) =>
	new Intl.NumberFormat(getLocale(), { style: 'percent' }).format(value);

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Reveals an element the first time it scrolls into view: `data-reveal` is `"pending"` while
 * hidden and `"in"` once shown, and the stylesheet animates between the two. Above-the-fold
 * markup may start as `"pending"` itself so it never flashes before the animation. With reduced
 * motion the element is shown at once.
 */
export const reveal = (node: HTMLElement) => {
	if (reducedMotion()) {
		node.dataset.reveal = 'in';
		return;
	}
	node.dataset.reveal = node.dataset.reveal === 'in' ? 'in' : 'pending';
	const observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			node.dataset.reveal = 'in';
			observer.disconnect();
		},
		{ threshold: 0.15, rootMargin: '0px 0px -6% 0px' }
	);
	observer.observe(node);
	return { destroy: () => observer.disconnect() };
};

/** Sets `data-live` while a section is near the viewport, so its looping animations can pause offscreen. */
export const live = (node: HTMLElement) => {
	const observer = new IntersectionObserver(
		([entry]) => (node.dataset.live = String(entry.isIntersecting)),
		{ rootMargin: '100px 0px' }
	);
	observer.observe(node);
	return { destroy: () => observer.disconnect() };
};

/** Counts a number up from zero when it scrolls into view. The server-rendered text is the final value. */
export const countUp = (
	node: HTMLElement,
	{ to, suffix = '' }: { to: number; suffix?: string }
) => {
	if (reducedMotion()) return;
	const render = (value: number) => (node.textContent = formatNumber(Math.round(value)) + suffix);
	render(0);
	let frame = 0;
	const observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			observer.disconnect();
			const start = performance.now();
			const duration = 2200;
			const step = (now: number) => {
				const progress = Math.min((now - start) / duration, 1);
				render(to * (1 - Math.pow(1 - progress, 4)));
				if (progress < 1) frame = requestAnimationFrame(step);
			};
			frame = requestAnimationFrame(step);
		},
		{ threshold: 0.5 }
	);
	observer.observe(node);
	return {
		destroy() {
			observer.disconnect();
			cancelAnimationFrame(frame);
		}
	};
};
