/**
 * Endpoint `soc-levels` (adapter `kcm`) : limite de charge réglée dans la voiture.
 * L'appel lui-même reste dans `RenaultClient.getSocLevels` (jetons de connexion) ; ici, le type du résultat et la lecture de la réponse.
 */

/**
 * Limite de charge réglée dans la voiture :
 * - `ok` : la voiture renvoie une limite valide (1 à 100 %) ;
 * - `unsupported` : l'API répond que la voiture ne la gère pas (4xx, ou réponse sans `socTarget` valide) ;
 * - `unavailable` : échec temporaire (réseau, 5xx, connexion, quota), on ne peut rien conclure.
 */
export type RenaultSocLevelsResult =
    | { status: 'ok'; socTarget: number; lastEnergyUpdateTimestamp?: string }
    | { status: 'unsupported' }
    | { status: 'unavailable' };

/** Statuts HTTP 4xx qui ne disent rien de la voiture (délai, quota) : on les traite comme un échec temporaire. */
const TRANSIENT_CLIENT_STATUSES = new Set([408, 429]);

/** Classe la réponse de `soc-levels` (statut HTTP + corps JSON, null si illisible). */
export function parseSocLevelsResponse(httpStatus: number, body: any): RenaultSocLevelsResult {
    if (httpStatus >= 500 || TRANSIENT_CLIENT_STATUSES.has(httpStatus)) return { status: 'unavailable' };
    if (httpStatus >= 400) return { status: 'unsupported' };
    if (httpStatus < 200 || httpStatus >= 300 || body === null || typeof body !== 'object') return { status: 'unavailable' };

    const socTarget = body.socTarget;
    if (typeof socTarget !== 'number' || !Number.isInteger(socTarget) || socTarget < 1 || socTarget > 100) {
        return { status: 'unsupported' };
    }
    const timestamp = typeof body.lastEnergyUpdateTimestamp === 'string' ? body.lastEnergyUpdateTimestamp : undefined;
    return { status: 'ok', socTarget, lastEnergyUpdateTimestamp: timestamp };
}
