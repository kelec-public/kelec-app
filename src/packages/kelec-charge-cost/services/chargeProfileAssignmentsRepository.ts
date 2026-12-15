import { VinStorage } from "../../kelec-storage/vinStorage";

/** Forme stockée : le profil de recharge choisi pour une charge, repérée par son début. */
export type ChargeProfileAssignmentJSON = {
    chargeStartDate: string;
    profileId: string;
};

const KEY = 'chargeProfileAssignments';

/**
 * Profils de recharge choisis pour les charges, par voiture (`<vin>/chargeProfileAssignments`).
 * Stockés à part des charges, comme les prix saisis : une synchro remplace la charge stockée par celle de l'API.
 * Rangés ici, avec les profils : la suppression d'un profil fait passer ses charges sur un autre profil.
 * L'historique (kelec-charge-history) les lit et les écrit charge par charge.
 */
export const ChargeProfileAssignmentsRepository = {
    async get(vin: string): Promise<ChargeProfileAssignmentJSON[]> {
        return await VinStorage.getJSON<ChargeProfileAssignmentJSON[]>(vin, KEY) ?? [];
    },

    async save(vin: string, assignments: ChargeProfileAssignmentJSON[]): Promise<void> {
        await VinStorage.setJSON(vin, KEY, assignments);
    },

    /** Nombre de charges rattachées à ce profil. */
    async count(vin: string, profileId: string): Promise<number> {
        return (await this.get(vin)).filter(entry => entry.profileId === profileId).length;
    },

    /** Les charges rattachées au profil `from` passent au profil `to`. */
    async reassign(vin: string, from: string, to: string): Promise<void> {
        const assignments = await this.get(vin);
        if (!assignments.some(entry => entry.profileId === from)) return;
        await this.save(vin, assignments.map(entry => entry.profileId === from ? { ...entry, profileId: to } : entry));
    },
};
