import { VinStorage } from "../../kelec-storage/vinStorage";
import { saveNativeImage } from "../../../lib/storage/sharedPlatformsData";

const KEY = 'image';

/**
 * Photos déjà lues, gardées en mémoire : une image recréée (ex. voiture qui change de place sur la page compte)
 * s'affiche tout de suite, sans relire le stockage (sinon elle est vide un instant).
 */
const cache = new Map<string, string>();

/** Photo d'une voiture (base64 JPEG), aussi transmise aux widgets natifs. */
export const CarImageRepository = {
    /** null si aucune image n'a été enregistrée. */
    async get(vin: string): Promise<string | null> {
        const image = await VinStorage.getString(vin, KEY);
        if (image) cache.set(vin, image);
        else cache.delete(vin);
        return image || null;
    },

    /** Photo déjà lue (en mémoire), sans attendre le stockage ; null si elle n'a pas encore été lue. */
    peek(vin: string): string | null {
        return cache.get(vin) ?? null;
    },

    async save(vin: string, image: string): Promise<void> {
        await saveNativeImage(image, vin);
        await VinStorage.setString(vin, KEY, image);
        cache.set(vin, image);
    },
};

/** URI affichable par <Image>. */
export const toImageUri = (image: string): string => `data:image/jpeg;base64,${image}`;
