/**
 * Share of requests routed to the small model.
 * Assumption: 60% of requests are easy enough for the small model.
 */
export const ROUTING_EASY_SHARE = 0.6;

/** Flat 20% off list price (Meterline assumption). */
export const COMMITTED_DISCOUNT = 0.2;

/** Monthly savings under this fraction of current spend count as already efficient. */
export const EFFICIENT_PCT_THRESHOLD = 0.05;

/** Monthly savings under this many USD count as already efficient. */
export const EFFICIENT_USD_THRESHOLD = 50;
