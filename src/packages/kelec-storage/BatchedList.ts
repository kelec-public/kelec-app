import AsyncStorage from "@react-native-async-storage/async-storage";
import { vinKey, VinStorage } from "./vinStorage";

// Réduire les allers-retours natifs sans charger tous les lots JSON en mémoire à la fois.
const BATCHES_PER_CALL = 32;

type BatchedListConfig = {
    /** Préfixe des clés : `<name>Amount` (nombre d'éléments) et `<name>Index<i>` (lots). */
    name: string;
    batchSize?: number;
    /** Ancienne clé où toute la liste tenait dans une seule entrée ; lue en priorité, supprimée à l'écriture. */
    legacyKey?: string;
};

/**
 * Liste JSON d'une voiture stockée en plusieurs lots, pour ne pas dépasser
 * la taille maximale d'une entrée AsyncStorage.
 */
class BatchedList<T> {
    private readonly name: string;
    private readonly batchSize: number;
    private readonly legacyKey?: string;

    constructor({ name, batchSize = 50, legacyKey }: BatchedListConfig) {
        this.name = name;
        this.batchSize = batchSize;
        this.legacyKey = legacyKey;
    }

    private get amountKey(): string {
        return `${this.name}Amount`;
    }

    private batchKey(index: number): string {
        return `${this.name}Index${index}`;
    }

    /** Renvoie null si la liste n'a jamais été enregistrée. */
    async read(vin: string): Promise<T[] | null> {
        const amountKey = vinKey(vin, this.amountKey);
        const legacyKey = this.legacyKey && vinKey(vin, this.legacyKey);
        const metadata = await AsyncStorage.getMany(legacyKey ? [legacyKey, amountKey] : [amountKey]);
        if (legacyKey && metadata[legacyKey] != null) {
            const legacy = JSON.parse(metadata[legacyKey]) as T[] | null;
            if (legacy !== null) return legacy;
        }

        const amount = metadata[amountKey];
        if (amount == null) return null;

        const items: T[] = [];
        const batchCount = Math.ceil(parseInt(amount) / this.batchSize);
        for (let i = 0; i < batchCount; i += BATCHES_PER_CALL) {
            const length = Math.min(BATCHES_PER_CALL, batchCount - i);
            const keys = Array.from({ length }, (_, j) => vinKey(vin, this.batchKey(i + j)));
            const batches = await AsyncStorage.getMany(keys);
            for (const key of keys) {
                const raw = batches[key];
                if (raw != null) items.push(...(JSON.parse(raw) ?? []));
            }
        }
        return items;
    }

    async write(vin: string, items: T[]): Promise<void> {
        const batchCount = Math.ceil(items.length / this.batchSize);
        let entries: Record<string, string> = {};
        for (let i = 0; i < batchCount; i++) {
            const batch = items.slice(i * this.batchSize, (i + 1) * this.batchSize);
            entries[vinKey(vin, this.batchKey(i))] = JSON.stringify(batch);
            if ((i + 1) % BATCHES_PER_CALL === 0 && i + 1 < batchCount) {
                await AsyncStorage.setMany(entries);
                entries = {};
            }
        }
        entries[vinKey(vin, this.amountKey)] = items.length.toString();
        await AsyncStorage.setMany(entries);

        if (this.legacyKey && await VinStorage.getString(vin, this.legacyKey) !== null) {
            await VinStorage.remove(vin, this.legacyKey);
        }
    }
}

export default BatchedList;
