const MINUTE_MS = 60_000;
const CYCLE_MS = 10 * MINUTE_MS;

/** Une minute entamée reste affichée jusqu'à la fin du cycle. */
export function getHvacCountdown(launchedAt: number, now: number) {
    const remaining = launchedAt + CYCLE_MS - now;
    if (!Number.isFinite(remaining) || remaining <= 0 || remaining > CYCLE_MS) return null;

    return {
        minutes: Math.ceil(remaining / MINUTE_MS),
        nextUpdateMs: remaining % MINUTE_MS || MINUTE_MS,
    };
}
