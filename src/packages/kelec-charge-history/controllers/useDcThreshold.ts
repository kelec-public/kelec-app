import { useEffect, useState } from "react";
import { CarTypeRepository } from "../../kelec-garage";
import Charge from "../models/Charge";

/**
 * Seuil DC (kW) de la voiture, d'après la puissance de son chargeur embarqué (`CarType`).
 * Seuil par défaut tant que le modèle n'est pas lu, ou s'il n'est pas renseigné.
 */
export function useDcThreshold(vin: string): number {
    const [dcThresholdKw, setDcThresholdKw] = useState(Charge.DC_THRESHOLD_KW);

    useEffect(() => {
        let isMounted = true;
        CarTypeRepository.get(vin).then(carType => {
            if (isMounted) setDcThresholdKw(Charge.dcThresholdKw(carType?.getMaxAcCharging()));
        });
        return () => {
            isMounted = false;
        };
    }, [vin]);

    return dcThresholdKw;
}
