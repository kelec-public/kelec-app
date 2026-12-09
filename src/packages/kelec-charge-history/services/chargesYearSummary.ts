import Charge from "../models/Charge";
import { ChargesChartScale, ChargesSummaryMetric, ChargesSummaryMonth, ChargesYearSummary } from "../models/ChargesYearSummary";

/** Années qui ont au moins une charge, de la plus récente à la plus ancienne. */
export const getChargeYears = (charges: Charge[]): number[] =>
    [...new Set(charges.map(charge => charge.getStartDate().getFullYear()))].sort((a, b) => b - a);

/** Bilan de l'année : une charge compte pour le mois où elle commence. */
export const buildYearSummary = (charges: Charge[], year: number, now: Date = new Date()): ChargesYearSummary => {
    const months: ChargesSummaryMonth[] = Array.from({ length: 12 }, (_, monthNumber) => ({
        monthNumber,
        count: 0,
        energy: 0,
        minutes: 0,
        isFuture: new Date(year, monthNumber, 1).getTime() > now.getTime(),
    }));

    for (const charge of charges) {
        const start = charge.getStartDate();
        if (start.getFullYear() !== year) continue;
        const month = months[start.getMonth()];
        month.count++;
        month.energy += charge.getEnergyRecovered();
        month.minutes += charge.getDurationInMinutes();
    }

    return {
        year,
        months,
        totalCount: months.reduce((sum, month) => sum + month.count, 0),
        totalEnergy: Math.round(months.reduce((sum, month) => sum + month.energy, 0) * 10) / 10,
        totalMinutes: Math.floor(months.reduce((sum, month) => sum + month.minutes, 0)),
    };
};

/** Valeur du mois pour la donnée choisie (durée en heures). */
export const getMetricValue = (month: ChargesSummaryMonth, metric: ChargesSummaryMetric): number => {
    switch (metric) {
        case 'count': return month.count;
        case 'energy': return month.energy;
        case 'time': return month.minutes / 60;
    }
};

/** Nombre maximal de graduations au-dessus de 0 (sur le Figma : 0 à 30, tous les 5). */
const MAX_TICKS = 7;
const NICE_FACTORS = [1, 2, 5];

/** Échelle « ronde » qui contient `maxValue` : le plus petit pas de 1, 2 ou 5 × 10ⁿ (au moins 1) qui tient en 7 graduations. */
export const getChartScale = (maxValue: number): ChargesChartScale => {
    for (let magnitude = 1; ; magnitude *= 10) {
        const step = NICE_FACTORS.map(factor => factor * magnitude)
            .find(candidate => Math.ceil(maxValue / candidate) <= MAX_TICKS);
        if (step !== undefined) return { step, max: Math.max(step, Math.ceil(maxValue / step) * step) };
    }
};
