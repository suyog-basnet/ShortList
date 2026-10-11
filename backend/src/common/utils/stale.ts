const STALE_AFTER_MS = 5 * 60 * 1000;

/**
 * A job left in 'processing' for longer than this almost certainly died with the
 * process that was running it (restart, crash). Treat it as failed so clients
 * polling it stop waiting.
 */
export function isStaleProcessing(row: { status: string; createdAt: Date }): boolean {
  return row.status === 'processing' && Date.now() - new Date(row.createdAt).getTime() > STALE_AFTER_MS;
}
