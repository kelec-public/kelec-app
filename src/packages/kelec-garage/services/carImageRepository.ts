import { VinStorage } from "../../kelec-storage/vinStorage";
import { saveNativeImage } from "../../../lib/storage/sharedPlatformsData";
import { CarPhotoSource, CarPhotoSourceStore } from "./carPhotoSource";

/** Image affichée (celle du constructeur, ou la photo choisie par l'utilisateur), aussi lue par les widgets natifs. */
const KEY = 'image';
/** Image du constructeur, mise de côté tant que l'utilisateur affiche sa propre photo. Absente sinon. */
const ORIGINAL_KEY = 'originalImage';

/**
 * Photos déjà lues, gardées en mémoire : une image recréée (ex. voiture qui change de place sur la page compte)
 * s'affiche tout de suite, sans relire le stockage (sinon elle est vide un instant).
 */
const cache = new Map<string, string>();

type Listener = (image: string) => void;
/** Vues qui affichent l'image d'une voiture : prévenues quand elle change. */
const listeners = new Map<string, Set<Listener>>();

/** Enregistre l'image affichée, la transmet aux widgets et prévient les vues. */
const show = async (vin: string, image: string): Promise<void> => {
    await saveNativeImage(image, vin);
    await VinStorage.setString(vin, KEY, image);
    cache.set(vin, image);
    listeners.get(vin)?.forEach(listener => listener(image));
};

/**
 * Photo d'une voiture (base64), aussi transmise aux widgets natifs.
 * L'utilisateur peut la remplacer par sa propre photo (`saveCustom`) puis revenir à celle du constructeur (`restoreOriginal`).
 */
export const CarImageRepository = {
    /** Image affichée ; null si aucune image n'a été enregistrée. */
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

    /**
     * Image du constructeur (ajout de la voiture). Si l'utilisateur affiche sa propre photo,
     * elle est gardée : l'image du constructeur est seulement mise de côté pour `restoreOriginal`.
     */
    async save(vin: string, image: string): Promise<void> {
        if (await this.hasCustom(vin)) {
            await VinStorage.setString(vin, ORIGINAL_KEY, image);
            return;
        }
        await show(vin, image);
    },

    /**
     * Affiche la photo choisie par l'utilisateur (déjà recadrée), en mettant de côté l'image du constructeur (la première fois).
     * `source` (photo d'origine et cadrage) permet de reprendre le recadrage plus tard (`getCustomSource`).
     */
    async saveCustom(vin: string, image: string, source?: CarPhotoSource): Promise<void> {
        if (!(await this.hasCustom(vin))) {
            const original = await VinStorage.getString(vin, KEY);
            await VinStorage.setString(vin, ORIGINAL_KEY, original ?? '');
        }
        if (source) await CarPhotoSourceStore.save(vin, source);
        else await CarPhotoSourceStore.remove(vin);
        await show(vin, image);
    },

    /** Photo d'origine et cadrage de l'image de l'utilisateur ; null si elle n'en a pas (ou si ce n'est pas une photo de l'utilisateur). */
    async getCustomSource(vin: string): Promise<CarPhotoSource | null> {
        if (!(await this.hasCustom(vin))) return null;
        return CarPhotoSourceStore.get(vin);
    },

    /** Revient à l'image du constructeur. Ne fait rien si l'utilisateur n'a pas mis sa propre photo. */
    async restoreOriginal(vin: string): Promise<void> {
        const original = await VinStorage.getString(vin, ORIGINAL_KEY);
        if (original === null) return;
        await show(vin, original);
        await VinStorage.remove(vin, ORIGINAL_KEY);
        await CarPhotoSourceStore.remove(vin);
    },

    /** true si l'image affichée est une photo choisie par l'utilisateur. */
    async hasCustom(vin: string): Promise<boolean> {
        return (await VinStorage.getString(vin, ORIGINAL_KEY)) !== null;
    },

    /** Appelle `listener` à chaque nouvelle image affichée pour cette voiture ; renvoie la fonction de désabonnement. */
    subscribe(vin: string, listener: Listener): () => void {
        const forVin = listeners.get(vin) ?? new Set<Listener>();
        forVin.add(listener);
        listeners.set(vin, forVin);
        return () => {
            forVin.delete(listener);
            if (forVin.size === 0) listeners.delete(vin);
        };
    },
};

/** Début de la signature d'un fichier PNG, encodée en base64. */
const PNG_BASE64_PREFIX = 'iVBORw0KGgo';

/** URI affichable par <Image> : PNG (photo ronde de l'utilisateur, coins transparents) ou JPEG. */
export const toImageUri = (image: string): string =>
    `data:image/${image.startsWith(PNG_BASE64_PREFIX) ? 'png' : 'jpeg'};base64,${image}`;
