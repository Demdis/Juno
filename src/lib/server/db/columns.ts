import { sql } from 'drizzle-orm';
import { customType } from 'drizzle-orm/pg-core';

/** Clock-millisecond default matching the previous SQLite unixepoch expression. */
export const timestampMsDefault = sql`(floor(extract(epoch from clock_timestamp()) * 1000)::bigint)`;

export const jsonbArrayDefault = sql`'[]'::jsonb`;

/**
 * Persist timestamps as epoch milliseconds. Application code already treats these
 * columns as `Date` values, and optimistic-concurrency comparisons stay exact.
 */
export const timestampMs = customType<{ data: Date; driverData: string }>({
	dataType() {
		return 'bigint';
	},
	toDriver(value) {
		return String(value instanceof Date ? value.getTime() : value);
	},
	fromDriver(value) {
		return new Date(typeof value === 'bigint' ? Number(value) : Number(value));
	}
});

/**
 * Bind a Date as epoch milliseconds. Drizzle comparison operators do not run
 * custom `toDriver` converters, so `gt(timestampMsColumn, new Date())` becomes
 * `bigint > timestamptz` and fails at runtime.
 */
export const timestampMsValue = (value: Date | number) => {
	const milliseconds = value instanceof Date ? value.getTime() : value;
	if (!Number.isFinite(milliseconds)) {
		throw new Error('timestampMsValue requires a finite Date or epoch millisecond count.');
	}
	return sql`${milliseconds}::bigint`;
};
