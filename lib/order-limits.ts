/** Order limits shared by the basket and the checks in lib/schemas.ts. Kept apart so the shop page
 * can use them without loading the whole checking library (zod). */
export const MAX_LINE_QTY = 50;

/** Most days ahead a shop can take orders for. A bigger saved value is cut down to this when read. */
export const MAX_BOOKING_WINDOW_DAYS = 365;
