import { VinStorage } from "../../kelec-storage/vinStorage";

const KEY = 'carChargingLimit';

/** Limite de charge lue dans la voiture (API `soc-levels`), en %. */
export type CarChargingLimit = {
    socTarget: number;
    /** Date de la dernière mise à jour de la limite par la voiture, si l'API la donne. */
    lastEnergyUpdateTimestamp?: string;
};

/**
 * Dernière limite de charge connue d'une voiture, lue dans la voiture (Renault / Dacia / Alpine).
 * Gardée à part du modèle (`CarType`) : la limite saisie par l'utilisateur y reste, elle sert de repli.
 */
export const CarChargingLimitRepository = {
    /** null si la voiture ne remonte pas sa limite (ou si on ne l'a jamais récupérée). */
    async get(vin: string): Promise<CarChargingLimit | null> {
        try {
            return await VinStorage.getJSON<CarChargingLimit>(vin, KEY);
        } catch {
            return null;
        }
    },

    async save(vin: string, limit: CarChargingLimit): Promise<void> {
        await VinStorage.setJSON(vin, KEY, limit);
    },

    /** La voiture ne gère pas la limite : on revient à celle saisie par l'utilisateur. */
    async clear(vin: string): Promise<void> {
        await VinStorage.remove(vin, KEY);
    },
};
