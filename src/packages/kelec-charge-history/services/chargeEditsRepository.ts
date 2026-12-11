import { VinStorage } from "../../kelec-storage/vinStorage";
import ChargeEdits, { ChargeEditJSON } from "../models/ChargeEdits";

const KEY = 'chargeEdits';

/**
 * Corrections des charges saisies à la main, par voiture (`<vin>/chargeEdits`).
 * Stockées à part des charges : une synchro remplace la charge stockée par celle de l'API.
 */
export const ChargeEditsRepository = {
    async get(vin: string): Promise<ChargeEdits> {
        return ChargeEdits.fromJSON(await VinStorage.getJSON<ChargeEditJSON[]>(vin, KEY));
    },

    async save(vin: string, edits: ChargeEdits): Promise<void> {
        await VinStorage.setJSON(vin, KEY, edits.toJSON());
    },
};
