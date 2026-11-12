/** Client-only toggle for the feedback overlay mounted by the root layout. */
export const feedbackMode = $state({ open: false });

export function openFeedback() {
	feedbackMode.open = true;
}
