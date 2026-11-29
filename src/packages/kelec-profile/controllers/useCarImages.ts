import { useEffect, useState } from "react";
import { Image } from "react-native";
import { CarImageRepository, toImageUri } from "../../kelec-garage";

export type LoadedCarImage = {
    readonly uri: string;
    /** Proportions de la photo (largeur / hauteur), si elles ont pu être lues. */
    readonly aspect?: number;
};

const SIZE_TIMEOUT_MS = 500;

/** Proportions d'une image ; `undefined` si elles ne sont pas lisibles à temps (l'animation ne doit pas attendre). */
const readAspect = (uri: string): Promise<number | undefined> => new Promise(resolve => {
    const timeout = setTimeout(() => resolve(undefined), SIZE_TIMEOUT_MS);
    const done = (aspect: number | undefined) => {
        clearTimeout(timeout);
        resolve(aspect);
    };
    try {
        Image.getSize(uri, (width, height) => done(width > 0 && height > 0 ? width / height : undefined), () => done(undefined));
    } catch {
        done(undefined);
    }
});

/**
 * Images de plusieurs voitures et leurs proportions, chargées d'un coup : `undefined` tant que tout n'est pas lu.
 * Les proportions servent à placer exactement l'image volante sur la voiture dessinée (voir `containIn`).
 */
export function useCarImages(vins: string[]): Map<string, LoadedCarImage> | undefined {
    const [images, setImages] = useState<Map<string, LoadedCarImage>>();
    const key = vins.join('|');

    useEffect(() => {
        let isMounted = true;
        Promise.all(vins.map(async vin => {
            const stored = await CarImageRepository.get(vin);
            const uri = toImageUri(stored ?? '');
            return [vin, { uri, aspect: stored ? await readAspect(uri) : undefined }] as const;
        })).then(entries => {
            if (isMounted) setImages(new Map(entries));
        });
        return () => {
            isMounted = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    return images;
}
