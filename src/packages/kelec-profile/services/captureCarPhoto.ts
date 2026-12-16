import { ComponentRef, RefObject } from "react";
import { View } from "react-native";
import { captureRef } from "react-native-view-shot";
import { CarPhotoShape } from "../../kelec-garage";

/** Côté de l'image enregistrée, en pixels (la grande carte du compte l'affiche sur ~140 pt de haut). */
const OUTPUT_SIZE = 640;

/**
 * Image recadrée, telle qu'affichée dans le cadre (base64), ou null en cas d'échec.
 * Ronde : PNG aux coins transparents, pour que la forme se voie partout (cartes, widgets).
 * Carrée : JPEG, plus léger.
 */
export async function captureCarPhoto(frame: RefObject<ComponentRef<typeof View> | null>, shape: CarPhotoShape): Promise<string | null> {
    try {
        return await captureRef(frame, {
            format: shape === 'round' ? 'png' : 'jpg',
            quality: 0.85,
            result: 'base64',
            width: OUTPUT_SIZE,
            height: OUTPUT_SIZE,
            sizeUnit: 'px',
        });
    } catch (error) {
        console.log("Unable to capture the cropped car photo", error);
        return null;
    }
}
