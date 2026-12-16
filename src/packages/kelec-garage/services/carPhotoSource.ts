import { DocumentDirectoryPath, exists, mkdir, readFile, unlink, writeFile } from "react-native-fs";
import { VinStorage } from "../../kelec-storage/vinStorage";

export type CarPhotoShape = 'square' | 'round';

/**
 * Cadrage de la photo de l'utilisateur dans le cadre carré : zoom, décalage du centre de l'image
 * (en fraction du côté du cadre, pour ne pas dépendre de la taille de l'écran) et forme.
 */
export type CarPhotoCrop = {
    readonly zoom: number;
    readonly x: number;
    readonly y: number;
    readonly shape: CarPhotoShape;
};

/** Photo choisie par l'utilisateur, avant recadrage (base64 JPEG, dimensions en pixels), et son cadrage. */
export type CarPhotoSource = {
    readonly photo: string;
    readonly width: number;
    readonly height: number;
    readonly crop: CarPhotoCrop;
};

/** Dimensions et cadrage, dans AsyncStorage. */
const KEY = 'customImageSource';
type StoredSource = Omit<CarPhotoSource, 'photo'>;

/** La photo elle-même est dans un fichier : trop grande pour AsyncStorage (limite de taille d'une valeur sur Android). */
const DIRECTORY = `${DocumentDirectoryPath}/carPhotos`;
const photoPath = (vin: string) => `${DIRECTORY}/${vin}.jpg`;

/**
 * Photo d'origine de l'image personnalisée et son cadrage, pour pouvoir reprendre le recadrage plus tard.
 * Utilisé seulement par `CarImageRepository`.
 */
export const CarPhotoSourceStore = {
    async get(vin: string): Promise<CarPhotoSource | null> {
        const stored = await VinStorage.getJSON<StoredSource>(vin, KEY);
        if (!stored) return null;
        try {
            const photo = await readFile(photoPath(vin), 'base64');
            return photo ? { ...stored, photo } : null;
        } catch {
            return null;
        }
    },

    async save(vin: string, source: CarPhotoSource): Promise<void> {
        const { photo, ...stored } = source;
        if (!(await exists(DIRECTORY))) await mkdir(DIRECTORY);
        await writeFile(photoPath(vin), photo, 'base64');
        await VinStorage.setJSON(vin, KEY, stored);
    },

    async remove(vin: string): Promise<void> {
        await VinStorage.remove(vin, KEY);
        try {
            if (await exists(photoPath(vin))) await unlink(photoPath(vin));
        } catch (error) {
            console.log("Unable to delete the car photo", error);
        }
    },
};
