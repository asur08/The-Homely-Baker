/** An answer from one of our own API routes that was not OK. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * True when the order could not be saved because our side is down (no connection, or a 5xx answer),
 * not because something in the order needs fixing. Then the customer is offered WhatsApp instead.
 */
export function isOutageError(err: unknown): boolean {
  if (err instanceof ApiError) return err.status >= 500;
  // fetch() rejects with a TypeError when the server can't be reached at all.
  return err instanceof TypeError;
}
