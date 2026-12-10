import getNativeOpenCarRequests from "../../../specs/NativeOpenCarRequests";

/**
 * Module natif de la voiture à ouvrir, demandée par Spotlight, une Quick Action (iOS), un raccourci (Android)
 * ou un widget (spec : src/specs/NativeOpenCarRequests.ts). Absent dans les tests.
 */
const nativeModule = () => getNativeOpenCarRequests();

/** Le VIN de la dernière demande, null s'il n'y en a pas. Une demande n'est lue qu'une fois. */
export async function consumeOpenCarRequest(): Promise<string | null> {
    try {
        return (await nativeModule()?.consume()) ?? null;
    } catch {
        return null;
    }
}

/** Prévient qu'une demande est arrivée (la lire avec consumeOpenCarRequest). Renvoie la désinscription. */
export function onOpenCarRequested(listener: () => void): () => void {
    const subscription = nativeModule()?.onOpenCarRequested(listener);
    return () => subscription?.remove();
}
