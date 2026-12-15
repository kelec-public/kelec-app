import ChargeStartIndex from "./ChargeStartIndex";
import Charge, { ChargeCurrentType } from "./Charge";

/**
 * Correction d'une charge, saisie à la main : seuls les champs corrigés sont présents.
 * Les noms sont ceux des champs de `Charge` (et des colonnes de l'export). Le début n'en fait pas partie :
 * c'est lui qui identifie la charge (synchro, import, prix saisis), il ne doit jamais changer.
 */
export type ChargeCorrection = {
    chargeEndDate?: string;
    chargeStartBatteryLevel?: number;
    chargeEndBatteryLevel?: number;
    chargeEnergyRecovered?: number;
    mileageAtStart?: number;
    V2GEnergyDischarged?: number;
    currentType?: ChargeCurrentType;
};

export type CorrectionField = keyof ChargeCorrection;

/** Champs corrigeables, dans l'ordre de l'écran et de la colonne `editedFields` de l'export. */
export const CORRECTION_FIELDS: readonly CorrectionField[] = [
    'chargeEndDate',
    'chargeStartBatteryLevel',
    'chargeEndBatteryLevel',
    'chargeEnergyRecovered',
    'mileageAtStart',
    'V2GEnergyDischarged',
    'currentType',
];

/** Forme stockée : une correction par charge, repérée par son début. */
export type ChargeEditJSON = ChargeCorrection & {
    chargeStartDate: string;
};

/** Champs présents (non `undefined`) d'une correction. */
export function correctedFields(correction: ChargeCorrection): CorrectionField[] {
    return CORRECTION_FIELDS.filter(field => correction[field] !== undefined);
}

/**
 * Charge avec sa correction appliquée (copie). Une fin corrigée recalcule la durée ;
 * un kilométrage corrigé n'est plus approximatif.
 */
export function applyCorrection(charge: Charge, correction: ChargeCorrection): Charge {
    const json = { ...charge };
    for (const field of correctedFields(correction)) {
        Object.assign(json, { [field]: correction[field] });
    }
    if (correction.chargeEndDate !== undefined) {
        const minutes = (new Date(correction.chargeEndDate).getTime() - charge.getStartDate().getTime()) / 60000;
        json.chargeDuration = Math.max(0, Math.round(minutes));
    }
    if (correction.mileageAtStart !== undefined) json.inaccurateMileage = false;
    return Charge.fromJSON(json);
}

function correctionEntry(charge: Charge, correction: ChargeCorrection): ChargeEditJSON | null {
    const fields = correctedFields(correction);
    if (!fields.length) return null;
    const entry: ChargeEditJSON = { chargeStartDate: charge.getStartDate().toISOString() };
    fields.forEach(field => Object.assign(entry, { [field]: correction[field] }));
    return entry;
}

/**
 * Corrections saisies à la main, stockées à part des charges : une synchro remplace la charge stockée par celle de l'API,
 * une correction enregistrée dans la charge serait donc effacée. Elles sont appliquées par-dessus l'historique.
 * Une charge est retrouvée par son début, à 5 secondes près, comme les doublons et les prix saisis.
 */
class ChargeEdits {
    private readonly index: ChargeStartIndex<ChargeEditJSON>;

    constructor(private readonly entries: ChargeEditJSON[] = []) {
        this.index = new ChargeStartIndex(entries);
    }

    static fromJSON(json: ChargeEditJSON[] | null): ChargeEdits {
        return new ChargeEdits(json ?? []);
    }

    toJSON(): ChargeEditJSON[] {
        return this.entries;
    }

    isEmpty(): boolean {
        return this.entries.length === 0;
    }

    /** Correction de cette charge, ou `null`. */
    get(charge: Charge): ChargeCorrection | null {
        const found = this.index.find(charge);
        if (!found) return null;
        const correction: ChargeCorrection = {};
        correctedFields(found).forEach(field => Object.assign(correction, { [field]: found[field] }));
        return correction;
    }

    /** Copie avec la correction de cette charge (remplace l'ancienne) ; sans aucun champ, la charge n'est plus corrigée. */
    with(charge: Charge, correction: ChargeCorrection): ChargeEdits {
        const others = this.otherEntries(charge);
        const entry = correctionEntry(charge, correction);
        if (entry) others.push(entry);
        return new ChargeEdits(others);
    }

    without(charge: Charge): ChargeEdits {
        return new ChargeEdits(this.otherEntries(charge));
    }

    private otherEntries(charge: Charge) {
        const found = this.index.find(charge);
        return this.entries.filter(entry => entry !== found);
    }

    /** Charges avec leurs corrections (les charges sans correction sont gardées telles quelles). */
    applyTo(charges: Charge[]): Charge[] {
        if (this.isEmpty()) return charges;
        return charges.map(charge => {
            const correction = this.get(charge);
            return correction ? applyCorrection(charge, correction) : charge;
        });
    }

    /** La charge (ou, pour une charge fusionnée, une de ses sous-charges) a une correction. */
    isEdited(charge: Charge): boolean {
        if (charge.getIsAMergeCharge() && charge.getSubCharges().length > 0) {
            return charge.getSubCharges().some(subCharge => this.isEdited(subCharge));
        }
        return this.index.find(charge) !== undefined;
    }

    /** Import en une copie : priorité aux corrections locales puis à la première du fichier. */
    withMissing(corrections: { charge: Charge; correction: ChargeCorrection }[]): ChargeEdits {
        const next = new ChargeEdits([...this.entries]);
        for (const { charge, correction } of corrections) {
            if (next.index.find(charge)) continue;
            const entry = correctionEntry(charge, correction);
            if (!entry) continue;
            next.entries.push(entry);
            next.index.add(entry);
        }
        return next;
    }
}

export default ChargeEdits;
