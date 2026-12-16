import { ComponentRef, RefObject } from "react";
import { View } from "react-native";
import { captureRef } from "react-native-view-shot";

/** Côté de l'image enregistrée, en pixels (la grande carte du compte l'affiche sur ~140 pt de haut). */
const OUTPUT_SIZE = 640;

/**
 * Image recadrée, telle qu'affichée dans le cadre (base64), ou null en cas d'échec.
 * Toujours en PNG : ce que la photo ne couvre pas reste transparent (coins de la forme ronde,
 * bords d'une photo qui n'est pas carrée, fond d'un PNG transparent), partout où elle s'affiche (cartes, widgets).
 * En JPEG, ces zones deviendraient noires.
 */
export async function captureCarPhoto(frame: RefObject<ComponentRef<typeof View> | null>): Promise<string | null> {
    try {
        return await captureRef(frame, {
            format: 'png',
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
