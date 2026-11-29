/**
 * Se résout dès que `condition()` est vraie (vérifiée à chaque image), ou au bout de `timeoutMs` au plus tard.
 * `nextFrame` et `now` sont remplaçables pour les tests.
 */
export function waitUntil(
    condition: () => boolean,
    timeoutMs: number,
    nextFrame: (callback: () => void) => void = requestAnimationFrame,
    now: () => number = Date.now,
): Promise<void> {
    const deadline = now() + timeoutMs;
    return new Promise(resolve => {
        const check = () => {
            if (condition() || now() > deadline) resolve();
            else nextFrame(check);
        };
        check();
    });
}
