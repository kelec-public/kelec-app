import { useCallback, useRef } from "react";
import { waitUntil } from "../services/waitUntil";

/** Au-delà, on n'attend plus une image de la page compte (l'écran « Modifier l'ordre » se ferme quand même). */
export const IMAGES_SHOWN_TIMEOUT_MS = 1000;

const slotKey = (index: number, vin: string) => `${index}:${vin}`;

/**
 * Images de voiture réellement affichées sur la page compte, par place (« place:VIN »).
 * À la fermeture de « Modifier l'ordre », les copies volantes restent posées jusqu'à ce que les vraies images
 * soient affichées à leur place (sinon : un flash, surtout sur Android, qui décode l'image recréée).
 */
export function useShownImages() {
    const shown = useRef(new Set<string>()).current;
    const callbacks = useRef(new Map<string, (isShown: boolean) => void>()).current;

    /** Rappel stable par place et par voiture (CarImage s'en sert dans un effet). */
    const onImageShown = (index: number, vin: string): ((isShown: boolean) => void) => {
        const key = slotKey(index, vin);
        let callback = callbacks.get(key);
        if (!callback) {
            callback = (isShown: boolean) => {
                if (isShown) shown.add(key);
                else shown.delete(key);
            };
            callbacks.set(key, callback);
        }
        return callback;
    };

    /** Se résout quand ces voitures (dans cet ordre, place 0 = grande carte) sont affichées à leur place. */
    const waitForImagesShown = useCallback(
        (vins: string[]) => waitUntil(() => vins.every((vin, index) => shown.has(slotKey(index, vin))), IMAGES_SHOWN_TIMEOUT_MS),
        [shown],
    );

    return { onImageShown, waitForImagesShown };
}
