import { AppStorage } from "../../kelec-storage/appStorage";
import { ChargesHistoryLayout } from "../models/ChargesHistoryLayout";
import { normalizeChargesHistoryLayout } from "./chargesHistoryLayout";

const KEY = 'chargesHistoryLayout';

/** Personnalisation de l'écran d'historique (`chargesHistoryLayout`), commune à toutes les voitures. */
export const ChargesHistoryLayoutRepository = {
    async get(): Promise<ChargesHistoryLayout> {
        return normalizeChargesHistoryLayout(await AppStorage.getJSON<unknown>(KEY));
    },

    async save(layout: ChargesHistoryLayout): Promise<void> {
        await AppStorage.setJSON(KEY, layout);
    },
};
