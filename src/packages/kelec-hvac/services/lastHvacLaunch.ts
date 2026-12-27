import { VinStorage } from "../../kelec-storage/vinStorage";

const KEY = 'lastHvacLaunchAt';

export const LastHvacLaunch = {
    async get(vin: string): Promise<number | null> {
        const timestamp = Number(await VinStorage.getString(vin, KEY));
        return Number.isSafeInteger(timestamp) && timestamp > 0 ? timestamp : null;
    },

    async save(vin: string, timestamp: number): Promise<void> {
        await VinStorage.setString(vin, KEY, String(timestamp));
    },

    clear(vin: string): Promise<void> {
        return VinStorage.remove(vin, KEY);
    },
};
