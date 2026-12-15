import { VinStorage } from "../../kelec-storage/vinStorage";
import ChargeProfileAssignments, { ChargeProfileAssignmentJSON } from "../models/ChargeProfileAssignments";

const KEY = 'chargeProfileAssignments';

/**
 * Profils de recharge choisis pour les charges, par voiture (`<vin>/chargeProfileAssignments`).
 * Stockés à part des charges, comme les prix saisis : une synchro remplace la charge stockée par celle de l'API.
 */
export const ChargeProfileAssignmentsRepository = {
    async get(vin: string): Promise<ChargeProfileAssignments> {
        return ChargeProfileAssignments.fromJSON(await VinStorage.getJSON<ChargeProfileAssignmentJSON[]>(vin, KEY));
    },

    async save(vin: string, assignments: ChargeProfileAssignments): Promise<void> {
        await VinStorage.setJSON(vin, KEY, assignments.toJSON());
    },
};
