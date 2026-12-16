import { useCallback, useState } from "react";
import CarModel from "../../../lib/clients/cars/carModel";
import CarType from "../../../lib/clients/cars/carTypes/carType";
import { CarTypeRepository, useCarImage } from "../../kelec-garage";

const EMPTY_CAR_TYPE = new CarType({
    brand: { name: '', display_name: '' },
    model: { name: '', display_name: '', engine_type: '' },
    battery: { size: 0, max_ac_power: 0, max_dc_power: -1 },
    chargingLimit: 0,
});

export function useCarProfile(carModel: CarModel) {
    // suit les changements d'image (ex. photo choisie sur la page compte), sans attendre un retour sur la page
    const image = useCarImage(carModel.getVin());
    const [carType, setCarType] = useState<CarType>(EMPTY_CAR_TYPE);

    const reload = useCallback(async () => {
        const storedCarType = await CarTypeRepository.get(carModel.getVin());
        if (storedCarType) setCarType(storedCarType);
    }, [carModel]);

    // CarView appelle reload au premier focus et à chaque retour sur la page.
    return { image, carType, reload };
}