import { useEffect, useState } from "react";
import { LeasingData } from "../../../lib/clients/cars/carTypes/carType";
import { DropDownData } from "../../../screen/Common/DropDown";
import { CarChargingLimit, CarChargingLimitRepository, CarTypeRepository } from "../../kelec-garage";
import { CarTypeForm, EMPTY_CAR_TYPE_FORM, carTypeFromForm, chargingLimitMode, chargingLimitUpdatedAt, formFromCarType, isCarTypeFormValid } from "../models/carTypeForm";

/** Formulaire du modèle de la voiture : pré-rempli avec le modèle enregistré, enregistré à la validation. */
export function useCarTypeForm(vin: string) {
    const [form, setForm] = useState<CarTypeForm>(EMPTY_CAR_TYPE_FORM);
    // true après une tentative de validation incomplète : les champs manquants passent en rouge
    const [showErrors, setShowErrors] = useState(false);
    // limite de charge lue dans la voiture (null si elle ne la remonte pas) : la limite saisie n'est alors pas modifiable
    const [carChargingLimit, setCarChargingLimit] = useState<CarChargingLimit | null>(null);

    useEffect(() => {
        CarTypeRepository.get(vin).then(stored => {
            if (stored) setForm(formFromCarType(stored));
        });
        CarChargingLimitRepository.get(vin).then(setCarChargingLimit);
    }, [vin]);

    const update = (patch: Partial<CarTypeForm>) => setForm(current => ({ ...current, ...patch }));

    /** Enregistre si le formulaire est complet ; renvoie false (et affiche les erreurs) sinon. */
    const submit = async (): Promise<boolean> => {
        if (!isCarTypeFormValid(form)) {
            setShowErrors(true);
            return false;
        }
        await CarTypeRepository.save(vin, carTypeFromForm(form));
        return true;
    };

    return {
        form,
        showErrors,
        chargingLimitMode: chargingLimitMode(form, carChargingLimit?.socTarget ?? null),
        /** Valeur affichée par le slider : celle de la voiture si elle la remonte, sinon celle saisie. */
        displayedChargingLimit: carChargingLimit?.socTarget ?? form.chargingLimit,
        /** Dernière mise à jour de la limite par la voiture (slider bloqué seulement). */
        chargingLimitUpdatedAt: chargingLimitUpdatedAt(carChargingLimit?.lastEnergyUpdateTimestamp),
        // changer de marque ou de modèle invalide les choix qui en dépendent
        setBrand: (brand: DropDownData) => update({ brand, model: null, battery: null }),
        setModel: (model: DropDownData) => update({ model, battery: null }),
        setBattery: (battery: DropDownData) => update({ battery }),
        setChargingLimit: (chargingLimit: number) => update({ chargingLimit }),
        setLeasing: (leasing: LeasingData | undefined) => update({ leasing }),
        setSupportsV2G: (supportsV2G: boolean) => update({ supportsV2G }),
        submit,
    };
}
