import CarType, { CarTypeInterface } from "../../../lib/clients/cars/carTypes/carType";
import { VinStorage } from "../../kelec-storage/vinStorage";
import { saveNativeCarType } from "../../../lib/storage/sharedPlatformsData";

const KEY = 'carType';

/** Modèle technique d'une voiture (batterie, puissances, V2G…), choisi à l'ajout de la voiture. */
export const CarTypeRepository = {
    /** null si aucun modèle n'est enregistré, ou si l'entrée est incomplète (sans batterie). */
    async get(vin: string): Promise<CarType | null> {
        const stored = await VinStorage.getJSON<CarTypeInterface>(vin, KEY);
        if (!stored?.battery) return null;
        return new CarType(stored);
    },

    /** Aussi transmis aux widgets natifs, sous la même clé et au même format. */
    async save(vin: string, carType: CarType): Promise<void> {
        await VinStorage.setJSON(vin, KEY, carType);
        await saveNativeCarType(vin, carType);
    },
};
