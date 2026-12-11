import { AppStorage } from "../../kelec-storage/appStorage";
import { ChargeDetailLayout } from "../models/ChargeDetailLayout";
import { normalizeLayout } from "./detailGrid";

const KEY = 'chargeDetailLayout';

/** Disposition des cartes du détail d'une charge (`chargeDetailLayout`), commune à toutes les voitures. */
export const ChargeDetailLayoutRepository = {
    async get(): Promise<ChargeDetailLayout> {
        return normalizeLayout(await AppStorage.getJSON<unknown>(KEY));
    },

    async save(layout: ChargeDetailLayout): Promise<void> {
        await AppStorage.setJSON(KEY, layout);
    },
};
