import { ManualPriceUnit } from "../models/ChargePrice";

/**
 * Montant total payé, à partir de la saisie : le montant lui-même, ou le prix au kWh × l'énergie de la charge.
 * `null` si la saisie n'est pas valide, ou si un prix au kWh ne peut pas être appliqué (charge sans énergie).
 * C'est toujours le total qui est enregistré (`ChargeCostOverrides`).
 */
export function manualTotal(input: number | null, unit: ManualPriceUnit, energyKwh: number): number | null {
    if (input === null) return null;
    if (unit === 'total') return input;
    return energyKwh > 0 ? input * energyKwh : null;
}

/** Prix au kWh d'un montant, ou `null` (pas de montant, charge sans énergie). */
export function pricePerKwh(amount: number | null, energyKwh: number): number | null {
    if (amount === null || energyKwh <= 0) return null;
    return amount / energyKwh;
}

/** Saisie convertie quand on change d'unité : arrondie au centime (total) ou au dix-millième (au kWh). */
export function convertManualInput(total: number | null, unit: ManualPriceUnit, energyKwh: number): string {
    if (total === null) return '';
    const value = unit === 'total' ? total : pricePerKwh(total, energyKwh);
    if (value === null) return '';
    const decimals = unit === 'total' ? 2 : 4;
    return String(Number(value.toFixed(decimals)));
}
