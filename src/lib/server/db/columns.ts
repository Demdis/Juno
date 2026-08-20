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
