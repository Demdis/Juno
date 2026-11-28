export const RAPID_VOTE_THRESHOLD = 5;
export const RAPID_VOTE_WINDOW_MS = 5_000;
export const RAPID_VOTE_COOLDOWN_MS = 10_000;

export const isRapidVotingWindow = (castTimes: Date[]) =>
	castTimes.length >= RAPID_VOTE_THRESHOLD &&
	Math.max(...castTimes.map((date) => date.getTime())) -
		Math.min(...castTimes.map((date) => date.getTime())) <=
		RAPID_VOTE_WINDOW_MS;
