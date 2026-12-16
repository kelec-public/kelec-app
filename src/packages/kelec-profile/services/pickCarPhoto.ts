import { launchImageLibrary } from "react-native-image-picker";

/**
 * Plus grand côté de la photo choisie, en pixels. Elle n'est pas enregistrée telle quelle :
 * elle est d'abord recadrée (voir `captureCarPhoto`), assez grande pour garder du détail quand on zoome.
 */
const MAX_SIZE = 2048;

/** Photo choisie, à recadrer : base64 (format d'origine, JPEG ou PNG transparent) et dimensions en pixels. */
export type CarPhoto = {
    readonly image: string;
    readonly width: number;
    readonly height: number;
};

export type PickedCarPhoto =
    | { readonly kind: 'picked'; readonly photo: CarPhoto }
    | { readonly kind: 'cancelled' }
    | { readonly kind: 'error' };

/** Ouvre la galerie de l'utilisateur pour choisir une photo de sa voiture, réduite et encodée en base64.
 * Un PNG reste un PNG : la galerie le réduit sans perdre sa transparence (iOS et Android). */
export async function pickCarPhoto(): Promise<PickedCarPhoto> {
    try {
        const response = await launchImageLibrary({
            mediaType: 'photo',
            selectionLimit: 1,
            includeBase64: true,
            maxWidth: MAX_SIZE,
            maxHeight: MAX_SIZE,
            quality: 0.8,
        });
        if (response.didCancel) return { kind: 'cancelled' };

        const asset = response.assets?.[0];
        if (response.errorCode || !asset?.base64 || !asset.width || !asset.height) {
            console.log("Unable to pick a car photo", response.errorCode, response.errorMessage);
            return { kind: 'error' };
        }
        return { kind: 'picked', photo: { image: asset.base64, width: asset.width, height: asset.height } };
    } catch (error) {
        console.log("Unable to pick a car photo", error);
        return { kind: 'error' };
    }
}
