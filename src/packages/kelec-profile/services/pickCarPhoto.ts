import { launchImageLibrary } from "react-native-image-picker";

/**
 * Plus grand côté de la photo choisie, en pixels : elle est stockée en base64 (AsyncStorage)
 * et envoyée aux widgets, elle doit rester légère.
 */
const MAX_SIZE = 1024;

export type PickedCarPhoto =
    | { readonly kind: 'picked'; readonly image: string }
    | { readonly kind: 'cancelled' }
    | { readonly kind: 'error' };

/** Ouvre la galerie de l'utilisateur pour choisir une photo de sa voiture, réduite et encodée en base64 (JPEG). */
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

        const image = response.assets?.[0]?.base64;
        if (response.errorCode || !image) {
            console.log("Unable to pick a car photo", response.errorCode, response.errorMessage);
            return { kind: 'error' };
        }
        return { kind: 'picked', image };
    } catch (error) {
        console.log("Unable to pick a car photo", error);
        return { kind: 'error' };
    }
}
