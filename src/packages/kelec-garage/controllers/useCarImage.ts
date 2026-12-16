import { useEffect, useState } from "react";
import { CarImageRepository } from "../services/carImageRepository";

/**
 * Image enregistrée d'une voiture ('' tant qu'elle n'est pas chargée ou si elle n'existe pas).
 * Suit les changements (ex. photo choisie par l'utilisateur sur la page compte).
 */
export function useCarImage(vin: string): string {
    // tout de suite la photo déjà lue, puis celle du stockage (qui fait foi)
    const [image, setImage] = useState(() => CarImageRepository.peek(vin) ?? '');

    useEffect(() => {
        let isMounted = true;
        // une image changée pendant la lecture est plus récente que celle lue
        let hasChanged = false;
        const unsubscribe = CarImageRepository.subscribe(vin, updated => {
            hasChanged = true;
            setImage(updated);
        });
        CarImageRepository.get(vin).then(stored => {
            if (isMounted && !hasChanged) setImage(stored ?? '');
        });
        return () => {
            isMounted = false;
            unsubscribe();
        };
    }, [vin]);

    return image;
}
