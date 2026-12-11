import { Charge, ChargeCorrection, CORRECTION_FIELDS, CorrectionField } from "../../kelec-charge-history";
import { SpreadsheetRow } from "../models/SpreadsheetRow";
import { DateParser } from "./dateFormat";

/**
 * Colonnes lues dans le fichier : les noms des champs de `Charge`, écrits tels quels par l'export.
 * Les colonnes inconnues sont ignorées, notamment `isAMergeCharge`, `subCharges` (anciens exports,
 * cellule inutilisable), `subChargesCount` et `currency`. `cost` n'est lu que pour un prix saisi à la main (`isManualCost`),
 * `editedFields` et `currentType` seulement pour une correction (`parseCorrection`) : jamais dans la charge elle-même.
 */
export const DATE_COLUMNS = ['chargeStartDate', 'chargeEndDate'] as const;

/** Nombre, ou nombre écrit en texte (virgule décimale acceptée). */
const readNumber = (value: unknown): number | undefined => {
    if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
    if (typeof value !== 'string' || value.trim() === '') return undefined;
    const parsed = Number(value.trim().replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : undefined;
};

/** Booléen, ou `true` / `false` écrit en texte. */
const readBoolean = (value: unknown): boolean | undefined => {
    if (typeof value === 'boolean') return value;
    if (typeof value !== 'string') return undefined;
    const text = value.trim().toLowerCase();
    if (text === 'true') return true;
    if (text === 'false') return false;
    return undefined;
};

const readString = (value: unknown): string | undefined =>
    typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;

/** Date au format de l'API Renault (`2024-08-23T07:57:41Z`, sans millisecondes), comme les charges déjà stockées. */
export const toApiDate = (date: Date): string => date.toISOString().replace(/\.\d{3}Z$/, 'Z');

/**
 * Convertit une ligne du fichier en charge, ou null si une valeur indispensable manque ou est illisible
 * (dates, durée, niveaux de batterie).
 *
 * Une ligne fusionnée (export fait avec l'option de fusion) devient une charge simple :
 * le détail des sous-charges n'est pas dans le fichier.
 */
export const parseChargeRow = ({ cells }: SpreadsheetRow, parseDate: DateParser): Charge | null => {
    const start = parseDate(cells.chargeStartDate);
    const end = parseDate(cells.chargeEndDate);
    const duration = readNumber(cells.chargeDuration);
    const startLevel = readNumber(cells.chargeStartBatteryLevel);
    const endLevel = readNumber(cells.chargeEndBatteryLevel);

    if (start === null || end === null || duration === undefined || startLevel === undefined || endLevel === undefined) {
        return null;
    }

    return new Charge(
        toApiDate(start),
        toApiDate(end),
        duration,
        startLevel,
        endLevel,
        readNumber(cells.chargeEnergyRecovered),
        readString(cells.chargeEndStatus),
        false,
        [],
        readNumber(cells.mileageAtStart),
        readBoolean(cells.inaccurateMileage),
        readNumber(cells.V2GEnergyDischarged),
        readBoolean(cells.isV2G) ?? false,
    );
};

/**
 * Prix saisi à la main de la ligne (`cost` quand `isManualCost` est vrai), ou null.
 * Une ligne fusionnée est ignorée : son coût est la somme de ses sous-charges, qu'on ne peut pas répartir.
 * Le montant est repris tel quel, sans conversion : il est dans la devise des tarifs, qui est un simple réglage d'affichage.
 */
export const parseManualCost = ({ cells }: SpreadsheetRow): number | null => {
    if (readBoolean(cells.isManualCost) !== true || readBoolean(cells.isAMergeCharge) === true) return null;
    const cost = readNumber(cells.cost);
    return cost !== undefined && cost >= 0 ? cost : null;
};

/**
 * Correction saisie à la main de la ligne : les champs listés dans `editedFields`, avec les valeurs de la ligne
 * (qui sont les valeurs corrigées), ou null. Un champ illisible n'est pas repris ; une ligne fusionnée est ignorée
 * (ses sous-charges, qui portent les corrections, ne sont pas dans le fichier).
 */
export const parseCorrection = ({ cells }: SpreadsheetRow, parseDate: DateParser): ChargeCorrection | null => {
    if (readBoolean(cells.isAMergeCharge) === true) return null;
    const listed = readString(cells.editedFields)?.split(',').map(field => field.trim()) ?? [];
    const correction: Record<string, ChargeCorrection[CorrectionField]> = {};
    for (const field of CORRECTION_FIELDS.filter(name => listed.includes(name))) {
        const value = readCorrectionField(field, cells, parseDate);
        if (value !== undefined) correction[field] = value;
    }
    return Object.keys(correction).length > 0 ? correction : null;
};

/** Valeur corrigée d'un champ, lue dans la ligne ; `undefined` si elle est illisible. */
function readCorrectionField(field: CorrectionField, cells: SpreadsheetRow['cells'], parseDate: DateParser): ChargeCorrection[CorrectionField] {
    if (field === 'chargeEndDate') {
        const end = parseDate(cells.chargeEndDate);
        return end === null ? undefined : toApiDate(end);
    }
    if (field === 'currentType') {
        const type = readString(cells.currentType)?.toUpperCase();
        return type === 'AC' || type === 'DC' ? type : undefined;
    }
    const value = readNumber(cells[field]);
    return value !== undefined && value >= 0 ? value : undefined;
}
