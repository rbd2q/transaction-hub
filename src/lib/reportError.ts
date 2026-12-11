/** All unexpected errors go through here. In production they are sent on to monitoring. */
export function reportError(error: unknown): void {
  console.error('[transaction-hub]', error);
}
