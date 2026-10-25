import { expect, test } from '@playwright/test';
import { componentCatalog } from '../../src/lib/dev/component-playground/catalog';

test.use({ viewport: { width: 640, height: 720 }, deviceScaleFactor: 2 });

for (const scenario of componentCatalog) {
	test(`${scenario.id} exposes its declared isolated sections`, async ({ page }) => {
		for (const section of scenario.sections) {
			const query = new URLSearchParams({
				scenario: scenario.id,
				state: scenario.states[0].id,
				section,
				width: '640',
				height: '720'
			});
			await page.goto(`/__dev/components?${query}`);
			await expect(page.locator('[data-dev-scenario-ready="true"]')).toBeVisible();
			const surface = page.locator(`[data-preview-section="${section}"][data-preview-selected]`);
			await expect(surface).toBeVisible();
			expect(await surface.boundingBox()).toEqual({ x: 0, y: 0, width: 640, height: 720 });
			await expect(page.getByRole('complementary', { name: 'Component scenarios' })).toHaveCount(0);
		}
	});
}

test('gallery section links preserve selection and support real component interaction', async ({
	page
}) => {
	await page.goto(
		'/__dev/components?scenario=voting-cards&state=single-other&aspect=square&theme=dark'
	);
	await page
		.getByRole('navigation', { name: 'Isolated sections' })
		.getByRole('link', { name: 'card', exact: true })
		.click();
	await expect(page).toHaveURL(/section=card/);
	await expect(page.locator('html')).toHaveClass(/dark/);
	const input = page.getByPlaceholder('Describe where you live');
	await expect(input).toHaveValue('A small island');
	await input.fill('A coastal village');
	await expect(input).toHaveValue('A coastal village');
	await page.getByText('A large city', { exact: true }).click();
	await expect(page.getByRole('radio', { name: 'A large city', exact: true })).toBeChecked();
	await expect(input).not.toBeVisible();
});

test('Continue keeps its icon separate from its label on mobile and desktop', async ({ page }) => {
	for (const width of [390, 640]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto(
			`/__dev/components?scenario=voting-cards&state=multiple-empty&section=card&width=${width}&height=844`
		);
		await expect(page.locator('[data-dev-scenario-ready="true"]')).toBeVisible();
		const button = page.getByRole('button', { name: 'Continue', exact: true });
		await expect(button).toBeDisabled();
		for (const enabled of [false, true]) {
			if (enabled) {
				await page.getByText('Education and media literacy', { exact: true }).click();
				await expect(button).toBeEnabled();
			}
			const icon = await button.getByTestId('continue-action-icon').boundingBox();
			const label = await button.getByText('Continue', { exact: true }).boundingBox();
			expect(icon).not.toBeNull();
			expect(label).not.toBeNull();
			expect(label!.x - (icon!.x + icon!.width)).toBeGreaterThanOrEqual(8);
		}
	}
});

test('question titles stay compact and capped selection instructions fit on mobile', async ({
	page
}) => {
	for (const width of [390, 1024]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto(
			`/__dev/components?scenario=voting-cards&state=multiple-selected&section=card&width=${width}&height=844`
		);
		await expect(page.locator('[data-dev-scenario-ready="true"]')).toBeVisible();
		const title = page.getByRole('heading', { name: 'Which topics matter most to you?' });
		const typography = await title.locator('p').evaluate((element) => {
			const style = getComputedStyle(element);
			return { font: parseFloat(style.fontSize), line: parseFloat(style.lineHeight) };
		});
		expect(typography.line / typography.font).toBeLessThanOrEqual(1.3);
		const instruction = page.getByText('Select up to 3', { exact: true });
		await expect(instruction).toBeVisible();
		expect(
			await instruction.evaluate(
				(element) =>
					element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight)
			)
		).toBeLessThan(1.1);
	}
});

test('voting actions keep readable text contrast in light and dark themes', async ({ page }) => {
	for (const theme of ['light', 'dark']) {
		await page.goto(
			`/__dev/components?scenario=voting-buttons&state=default&section=actions&theme=${theme}`
		);
		await expect(page.locator('[data-dev-scenario-ready="true"]')).toBeVisible();
		for (const name of ['Continue', 'Agree', 'Skip', 'Disagree']) {
			const button = page.getByRole('button', { name, exact: true });
			for (const hovered of [false, true]) {
				if (hovered) await button.hover();
				await expect
					.poll(async () =>
						button.evaluate((element) => {
							const canvas = document.createElement('canvas');
							canvas.width = 2;
							canvas.height = 1;
							const context = canvas.getContext('2d')!;
							context.fillStyle = 'white';
							context.fillRect(0, 0, 2, 1);
							const ancestors: Element[] = [];
							for (let node: Element | null = element; node; node = node.parentElement) {
								ancestors.unshift(node);
							}
							for (const ancestor of ancestors) {
								context.fillStyle = getComputedStyle(ancestor).backgroundColor;
								context.fillRect(0, 0, 1, 1);
							}
							context.fillStyle = getComputedStyle(element).color;
							context.fillRect(1, 0, 1, 1);
							const pixels = context.getImageData(0, 0, 2, 1).data;
							function luminance(offset: number) {
								const channels = [0, 1, 2].map((index) => {
									const value = pixels[offset + index] / 255;
									return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
								});
								return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
							}
							const background = luminance(0);
							const foreground = luminance(4);
							return (
								(Math.max(background, foreground) + 0.05) /
								(Math.min(background, foreground) + 0.05)
							);
						})
					)
					.toBeGreaterThanOrEqual(4.5);
			}
		}
	}
});
