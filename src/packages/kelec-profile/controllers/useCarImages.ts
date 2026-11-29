import { useEffect, useState } from "react";
import { CarImageRepository, toImageUri } from "../../kelec-garage";

/** Images (URI) de plusieurs voitures, chargées d'un coup : `undefined` tant que toutes ne sont pas lues. */
export function useCarImages(vins: string[]): Map<string, string> | undefined {
    const [images, setImages] = useState<Map<string, string>>();
    const key = vins.join('|');

    useEffect(() => {
        let isMounted = true;
        Promise.all(vins.map(async vin => [vin, toImageUri((await CarImageRepository.get(vin)) ?? '')] as const))
            .then(entries => {
                if (isMounted) setImages(new Map(entries));
            });
        return () => {
            isMounted = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    return images;
}
