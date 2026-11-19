import type { ScenarioDefinition } from './types';

export const componentCatalog = [
	{
		id: 'auth-email',
		title: 'Auth email',
		group: 'Auth',
		sections: ['email'],
		description: 'Transactional verification and password-reset emails in light and dark clients.',
		states: [
			{ id: 'verify-light', label: 'Verify · light' },
			{ id: 'verify-dark', label: 'Verify · dark' },
			{ id: 'reset-light', label: 'Reset · light' },
			{ id: 'reset-dark', label: 'Reset · dark' }
		]
	},
	{
		id: 'avatar-upload',
		title: 'Avatar upload',
		group: 'Forms',
		description: 'Local fixtures for empty, populated, generated, and disabled avatar states.',
		sections: ['avatar'],
		states: [
			{ id: 'empty', label: 'Empty' },
			{ id: 'existing', label: 'Existing image' },
			{ id: 'generated', label: 'Generated choices' },
			{ id: 'square', label: 'Square logo' },
			{ id: 'disabled', label: 'Disabled' }
		]
	},
	{
		id: 'brand-foundation',
		title: 'Brand foundation',
		group: 'Brand',
		sections: ['foundation'],
		description: 'DEMDIS colours, typography, bubbles, brackets, and logo used by Juno.',
		states: [
			{ id: 'colors', label: 'Colours' },
			{ id: 'typography', label: 'Typography' },
			{ id: 'bubbles', label: 'Bubbles' },
			{ id: 'elements', label: 'Brackets and logo' }
		]
	},
	{
		id: 'butterfly',
		title: 'Butterfly mascot',
		group: 'Brand',
		sections: ['butterfly'],
		description: 'The selected four-segment Juno butterfly silhouette.',
		states: [
			{ id: 'still', label: 'Still', description: 'The final wing silhouette without motion.' },
			{ id: 'flapping', label: 'Flapping', description: 'Fast continuous flight cadence.' },
			{
				id: 'perched',
				label: 'Perched',
				description: 'Mostly still with an occasional double-flap.'
			},
			{
				id: 'ui-scale',
				label: 'UI scale',
				description: 'The selected butterfly at interface scale.'
			}
		]
	},
	{
		id: 'button',
		title: 'Button',
		group: 'Primitives',
		sections: ['button'],
		description: 'Button variants and interaction states.',
		states: [
			{ id: 'default', label: 'Default' },
			{ id: 'secondary', label: 'Secondary' },
			{ id: 'destructive', label: 'Destructive' },
			{ id: 'disabled', label: 'Disabled' }
		]
	},
	{
		id: 'cluster-map',
		title: 'Cluster map',
		group: 'Voting',
		sections: ['map'],
		description: 'Participant scatter map at realistic densities.',
		states: [
			{ id: 'misinformation', label: 'Misinformation · 913 people' },
			{ id: '10-two', label: '10 · 2 groups' },
			{ id: '10-three', label: '10 · 3 groups' },
			{ id: '10-three-you', label: '10 · 3 groups · you' },
			{ id: '100-two', label: '100 · 2 groups' },
			{ id: '100-three', label: '100 · 3 groups' },
			{ id: '100-three-you', label: '100 · 3 groups · you' },
			{ id: '5000-two', label: '5,000 · 2 groups' },
			{ id: '5000-three', label: '5,000 · 3 groups' },
			{ id: '5000-three-you', label: '5,000 · 3 groups · you' },
			{ id: '100-three-you-voting', label: '100 · 3 groups · you · voting page' }
		]
	},
	{
		id: 'cluster-statement-results',
		title: 'Cluster statements',
		group: 'Voting',
		sections: ['statements'],
		description: 'Consensus and group-defining statements under the cluster map.',
		states: [
			{ id: 'your-group', label: 'Your group' },
			{ id: 'consensus', label: 'Consensus' },
			{ id: 'group-b', label: 'Group B' },
			{ id: 'empty-group', label: 'Empty group' },
			{ id: 'voting-page', label: 'Voting page list' }
		]
	},
	{
		id: 'conversation-flow',
		title: 'Conversation flow',
		group: 'Voting',
		sections: ['flow'],
		description:
			'Server-driven conversation states with deterministic local remote-function fixtures.',
		states: [
			{ id: 'active', label: 'Active flow' },
			{ id: 'information', label: 'Information' },
			{ id: 'sign-in', label: 'Sign in' },
			{ id: 'cluster-processing', label: 'Cluster result · processing' },
			{ id: 'cluster-ready', label: 'Cluster result · ready' },
			{ id: 'completed', label: 'Completed' },
			{ id: 'rate-limited', label: 'Rate limited' },
			{ id: 'spam-protection', label: 'Spam protection' }
		]
	},
	{
		id: 'export-dialog',
		title: 'Statement export',
		group: 'Export',
		sections: ['table'],
		description: 'Table-row export dialog for a clustered statement snapshot.',
		states: [{ id: 'table', label: 'Statement table' }]
	},
	{
		id: 'markdown',
		title: 'Markdown',
		group: 'Forms',
		sections: ['markdown'],
		description: 'Formatted Markdown rendering and rich Markdown editing states.',
		states: [
			{ id: 'editor', label: 'Editor' },
			{ id: 'renderer', label: 'Renderer' },
			{ id: 'disabled', label: 'Disabled editor' }
		]
	},
	{
		id: 'public-report',
		title: 'Public report',
		group: 'Public report',
		sections: ['report'],
		description: 'The complete one-page public conversation report.',
		states: [{ id: 'complete', label: 'Complete report' }]
	},
	{
		id: 'report-ai-summary',
		title: 'Report AI summary',
		group: 'Public report',
		sections: ['summary'],
		description: 'Moderator AI summary button, generating animation, and label transition.',
		states: [
			{ id: 'idle', label: 'Idle' },
			{ id: 'generating', label: 'Generating' },
			{ id: 'error', label: 'Error' }
		]
	},
	{
		id: 'report-cluster-analysis',
		title: 'Report cluster analysis',
		group: 'Public report',
		sections: ['analysis'],
		description: 'Public map, defining group statements, convergence, and shared ground.',
		states: [
			{ id: 'four-groups', label: 'Four groups' },
			{ id: 'empty-group', label: 'Empty group' },
			{ id: 'skip-defined-group', label: 'Skip-defined group' },
			{ id: 'negative-consensus', label: 'Negative consensus' },
			{ id: 'three-groups', label: 'Three groups' },
			{ id: 'two-consensus', label: 'Two consensus' },
			{ id: 'one-consensus', label: 'One consensus' }
		]
	},
	{
		id: 'report-statements-table',
		title: 'Report statements table',
		group: 'Public report',
		sections: ['table'],
		description: 'Complete statement list with aggregate and per-group voting.',
		states: [{ id: 'default', label: 'Default' }]
	},
	{
		id: 'report-summary',
		title: 'Report summary',
		group: 'Public report',
		sections: ['summary'],
		description: 'Discussion title and published report statistics.',
		states: [
			{ id: 'open', label: 'Open discussion' },
			{ id: 'closed', label: 'Closed discussion' }
		]
	},
	{
		id: 'user-avatar',
		title: 'User avatar',
		group: 'Identity',
		sections: ['avatar'],
		description: 'Deterministic fallback, uploaded picture, and modifiable user-avatar states.',
		states: [
			{ id: 'fallback', label: 'Generated fallback' },
			{ id: 'picture', label: 'Uploaded picture' },
			{ id: 'modifiable', label: 'Modifiable' }
		]
	},
	{
		id: 'voting-buttons',
		title: 'Voting buttons',
		group: 'Voting',
		sections: ['actions'],
		description: 'Voting actions across their default, selected, disabled, and customized states.',
		states: [
			{ id: 'default', label: 'Default' },
			{ id: 'selected', label: 'Selected' },
			{ id: 'disabled', label: 'Disabled' },
			{ id: 'custom-labels', label: 'Custom labels' },
			{ id: 'without-icons', label: 'Without icons' }
		]
	},
	{
		id: 'voting-cards',
		title: 'Voting cards',
		group: 'Voting',
		sections: ['card'],
		description: 'Statement voting and conversation input cards based on the Paper designs.',
		states: [
			{ id: 'language-selector', label: 'Language selector' },
			{ id: 'perspective-empty', label: 'Perspective · empty' },
			{ id: 'statement-empty', label: 'Statement · empty' },
			{ id: 'statement-agree', label: 'Statement · agree' },
			{ id: 'statement-disabled', label: 'Statement · disabled' },
			{ id: 'agreement', label: 'Agreement question' },
			{ id: 'single-empty', label: 'Single select · empty' },
			{ id: 'single-selected', label: 'Single select · selected' },
			{ id: 'single-other', label: 'Single select · Other' },
			{ id: 'multiple-empty', label: 'Multiple select · empty' },
			{ id: 'multiple-selected', label: 'Multiple select · selected' },
			{ id: 'multiple-other', label: 'Multiple select · Other' },
			{ id: 'multiple-error', label: 'Multiple select · error' },
			{ id: 'short-empty', label: 'Short text · empty' },
			{ id: 'short-filled', label: 'Short text · filled' },
			{ id: 'long-empty', label: 'Long text · empty' },
			{ id: 'long-filled', label: 'Long text · filled' },
			{ id: 'long-error', label: 'Long text · error' },
			{ id: 'email-empty', label: 'Email · empty' },
			{ id: 'email-filled', label: 'Email · filled' },
			{ id: 'email-error', label: 'Email · error' },
			{ id: 'consent-empty', label: 'Consent · empty' },
			{ id: 'consent-selected', label: 'Consent · selected' },
			{ id: 'consent-error', label: 'Consent · error' },
			{ id: 'rating-empty', label: 'Rating · empty' },
			{ id: 'rating-selected', label: 'Rating · selected' },
			{ id: 'rating-required', label: 'Rating · required' },
			{ id: 'text', label: 'Information text' },
			{ id: 'cluster-processing', label: 'Cluster result · processing' },
			{ id: 'cluster-ready', label: 'Cluster result · ready' }
		]
	}
] as const satisfies readonly ScenarioDefinition[];

export function getScenarioDefinition(id: string): ScenarioDefinition {
	const definition = componentCatalog.find((scenario) => scenario.id === id);
	if (!definition) throw new Error(`Unknown component scenario: ${id}`);
	return definition;
}
