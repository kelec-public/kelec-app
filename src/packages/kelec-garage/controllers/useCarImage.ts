import { useEffect, useState } from "react";
import { CarImageRepository } from "../services/carImageRepository";

/** Image enregistrée d'une voiture ('' tant qu'elle n'est pas chargée ou si elle n'existe pas). */
export function useCarImage(vin: string): string {
    // tout de suite la photo déjà lue, puis celle du stockage (qui fait foi)
    const [image, setImage] = useState(() => CarImageRepository.peek(vin) ?? '');

    useEffect(() => {
        let isMounted = true;
        CarImageRepository.get(vin).then(stored => {
            if (isMounted) setImage(stored ?? '');
        });
        return () => {
            isMounted = false;
        };
    }, [vin]);

    return image;
}
