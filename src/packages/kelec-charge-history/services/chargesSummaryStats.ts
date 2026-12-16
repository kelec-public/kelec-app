import Charge from "../models/Charge";
import { ALL_YEARS, ChargesSummaryPeriod } from "../models/ChargesYearSummary";

/**
 * Chiffres des blocs du bilan pour une période, en plus des totaux de son graphique.
 * Les sessions V2G ne comptent ni dans le coût, ni dans la répartition AC / DC, ni dans les moyennes par charge
 * (elles ne sont pas de simples recharges : l'énergie va dans les deux sens).
 */
export type ChargesSummaryStats = {
    /** `null` sans tarif ni prix saisi, ou si aucune charge de la période n'a de coût connu. */
    cost: {
        total: number;
        /** Charges (hors V2G) dont le coût n'est pas connu : elles ne sont pas dans le total. */
        missing: number;
    } | null;
    /** Prix moyen du kWh payé (coût total ÷ énergie de ces charges) et ses extrêmes, d'une charge à l'autre. */
    kwhPrice: { average: number; min: number; max: number } | null;
    /** Nombre de charges en AC et en DC (selon le seuil de l'utilisateur). */
    acDc: { ac: number; dc: number };
    /** Moyennes par charge ; `null` sans charge. Puissance : énergie totale ÷ durée totale. */
    averageEnergy: number | null;
    averageMinutes: number | null;
    averagePower: number | null;
    averageLevelDelta: number | null;
};

/** Charges de la période : celles qui commencent dans l'année, ou toutes (« depuis le début »). */
export const chargesOfPeriod = (charges: readonly Charge[], period: ChargesSummaryPeriod): Charge[] =>
    period === ALL_YEARS ? [...charges] : charges.filter(charge => charge.getStartDate().getFullYear() === period);

export function buildSummaryStats(
    charges: readonly Charge[],
    costOf: ((charge: Charge) => number | null) | null,
    dcThresholdKw: number,
): ChargesSummaryStats {
    const recharges = charges.filter(charge => !charge.isV2G);
    const count = recharges.length;
    const energy = recharges.reduce((sum, charge) => sum + charge.getEnergyRecovered(), 0);
    const minutes = recharges.reduce((sum, charge) => sum + charge.getDurationInMinutes(), 0);
    const dc = recharges.filter(charge => charge.isDCCharge(dcThresholdKw)).length;

    return {
        ...costStats(recharges, costOf),
        acDc: { ac: count - dc, dc },
        averageEnergy: count > 0 ? energy / count : null,
        averageMinutes: count > 0 ? minutes / count : null,
        averagePower: minutes > 0 ? energy / (minutes / 60) : null,
        averageLevelDelta: count > 0
            ? recharges.reduce((sum, charge) => sum + charge.getEndPercentage() - charge.getStartPercentage(), 0) / count
            : null,
    };
}

function costStats(recharges: readonly Charge[], costOf: ((charge: Charge) => number | null) | null): Pick<ChargesSummaryStats, 'cost' | 'kwhPrice'> {
    if (!costOf) return { cost: null, kwhPrice: null };
    const costed = recharges
        .map(charge => ({ cost: costOf(charge), energy: charge.getEnergyRecovered() }))
        .filter((item): item is { cost: number; energy: number } => item.cost !== null);
    if (costed.length === 0) return { cost: null, kwhPrice: null };

    const total = costed.reduce((sum, item) => sum + item.cost, 0);
    const withEnergy = costed.filter(item => item.energy > 0);
    const energy = withEnergy.reduce((sum, item) => sum + item.energy, 0);
    const prices = withEnergy.map(item => item.cost / item.energy);
    return {
        cost: { total, missing: recharges.length - costed.length },
        kwhPrice: energy > 0
            ? { average: withEnergy.reduce((sum, item) => sum + item.cost, 0) / energy, min: Math.min(...prices), max: Math.max(...prices) }
            : null,
    };
}
