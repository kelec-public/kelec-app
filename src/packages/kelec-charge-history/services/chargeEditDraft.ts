import Charge, { ChargeCurrentType } from "../models/Charge";
import { ChargeCorrection } from "../models/ChargeEdits";

/** Facteur km → miles, le même que l'affichage (`getDistance`). */
const KM_TO_MILES = 0.621371;

/** Choix du type de courant : déduit de la puissance (`auto`) ou forcé. */
export type CurrentTypeChoice = 'auto' | ChargeCurrentType;

/** Brouillon du mode édition : textes des champs, tels que saisis. Le kilométrage est dans l'unité affichée. */
export type ChargeEditDraft = {
    endDate: Date;
    startLevel: string;
    endLevel: string;
    energy: string;
    mileage: string;
    v2gDischarged: string;
    currentType: CurrentTypeChoice;
};

type NumberField = 'chargeStartBatteryLevel' | 'chargeEndBatteryLevel' | 'chargeEnergyRecovered' | 'V2GEnergyDischarged';

export type DraftError = 'invalidValues' | 'endBeforeStart';

/** Kilométrage stocké (km) → valeur affichée (km ou miles, arrondie comme à l'affichage). */
export function displayedMileage(km: number, inMiles: boolean): number {
    return inMiles ? Math.round(km * KM_TO_MILES) : km;
}

const numberText = (value: number | undefined): string => value === undefined ? '' : String(value);

/** Brouillon initial : les valeurs affichées de la charge (corrections comprises). */
export function draftFrom(charge: Charge, inMiles: boolean): ChargeEditDraft {
    const mileage = charge.getMileageAtStart();
    return {
        endDate: charge.getEndDate(),
        startLevel: numberText(charge.chargeStartBatteryLevel),
        endLevel: numberText(charge.chargeEndBatteryLevel),
        energy: numberText(charge.chargeEnergyRecovered),
        mileage: mileage === undefined ? '' : String(displayedMileage(mileage, inMiles)),
        v2gDischarged: numberText(charge.V2GEnergyDischarged),
        currentType: charge.currentType ?? 'auto',
    };
}

/** Nombre saisi (virgule acceptée) ; `undefined` si vide, `null` si illisible ou négatif. */
function parse(text: string): number | undefined | null {
    const trimmed = text.trim();
    if (trimmed === '') return undefined;
    const value = Number(trimmed.replace(',', '.'));
    return Number.isFinite(value) && value >= 0 ? value : null;
}

/**
 * Correction à enregistrer : seuls les champs dont la valeur diffère des données de la voiture (`stored`) y sont.
 * Revenir à la valeur de la voiture retire donc la correction de ce champ. Un champ vidé garde la valeur de la voiture.
 */
export function correctionFromDraft(stored: Charge, draft: ChargeEditDraft, inMiles: boolean): ChargeCorrection | DraftError {
    const correction: ChargeCorrection = {};

    if (draft.endDate.getTime() !== stored.getEndDate().getTime()) {
        if (draft.endDate.getTime() <= stored.getStartDate().getTime()) return 'endBeforeStart';
        correction.chargeEndDate = draft.endDate.toISOString().replace(/\.\d{3}Z$/, 'Z');
    }

    const numbers: [NumberField, string, number | undefined][] = [
        ['chargeStartBatteryLevel', draft.startLevel, stored.chargeStartBatteryLevel],
        ['chargeEndBatteryLevel', draft.endLevel, stored.chargeEndBatteryLevel],
        ['chargeEnergyRecovered', draft.energy, stored.chargeEnergyRecovered],
        ['V2GEnergyDischarged', draft.v2gDischarged, stored.V2GEnergyDischarged],
    ];
    for (const [field, text, storedValue] of numbers) {
        const value = parse(text);
        if (value === null) return 'invalidValues';
        if (value === undefined || value === storedValue) continue;
        const isLevel = field === 'chargeStartBatteryLevel' || field === 'chargeEndBatteryLevel';
        if (isLevel && value > 100) return 'invalidValues';
        correction[field] = value;
    }

    const mileage = parse(draft.mileage);
    if (mileage === null) return 'invalidValues';
    const storedMileage = stored.getMileageAtStart();
    const storedDisplayed = storedMileage === undefined ? undefined : displayedMileage(storedMileage, inMiles);
    if (mileage !== undefined && mileage !== storedDisplayed) {
        correction.mileageAtStart = inMiles ? Math.round(mileage / KM_TO_MILES) : mileage;
    }

    if (draft.currentType !== 'auto') correction.currentType = draft.currentType;
    return correction;
}
