import Charge from "../models/Charge";
import { ChargesChartScale, ChargesSummary, ChargesSummaryBar, ChargesSummaryMetric } from "../models/ChargesYearSummary";

/** Années qui ont au moins une charge, de la plus récente à la plus ancienne. */
export const getChargeYears = (charges: Charge[]): number[] =>
    [...new Set(charges.map(charge => charge.getStartDate().getFullYear()))].sort((a, b) => b - a);

/** « Depuis le début » n'est proposé qu'avec au moins deux années d'historique. */
export const canShowAllYears = (years: number[]): boolean => years.length >= 2;

const emptyBar = (key: number, isFuture: boolean): ChargesSummaryBar => ({ key, count: 0, energy: 0, minutes: 0, isFuture });

/** Ajoute chaque charge à sa barre (`barOf` : undefined si la charge est hors période), puis calcule les totaux. */
const summarize = (
    period: ChargesSummary['period'],
    bars: ChargesSummaryBar[],
    charges: Charge[],
    barOf: (start: Date) => ChargesSummaryBar | undefined,
): ChargesSummary => {
    for (const charge of charges) {
        const bar = barOf(charge.getStartDate());
        if (bar === undefined) continue;
        bar.count++;
        bar.energy += charge.getEnergyRecovered();
        bar.minutes += charge.getDurationInMinutes();
    }
    return {
        period,
        bars,
        totalCount: bars.reduce((sum, bar) => sum + bar.count, 0),
        totalEnergy: Math.round(bars.reduce((sum, bar) => sum + bar.energy, 0) * 10) / 10,
        totalMinutes: Math.floor(bars.reduce((sum, bar) => sum + bar.minutes, 0)),
    };
};

/** Bilan d'une année, une barre par mois : une charge compte pour le mois où elle commence. */
export const buildYearSummary = (charges: Charge[], year: number, now: Date = new Date()): ChargesSummary => {
    const bars = Array.from({ length: 12 }, (_, monthNumber) =>
        emptyBar(monthNumber, new Date(year, monthNumber, 1).getTime() > now.getTime()));
    return summarize(year, bars, charges, start => start.getFullYear() === year ? bars[start.getMonth()] : undefined);
};

/**
 * Bilan depuis le début, une barre par année : de la première à la dernière année de l'historique,
 * années sans charge comprises (barre grise). Une charge compte pour l'année où elle commence.
 */
export const buildAllYearsSummary = (charges: Charge[]): ChargesSummary => {
    const years = getChargeYears(charges);
    const first = years[years.length - 1] ?? new Date().getFullYear();
    const last = years[0] ?? first;
    const bars = Array.from({ length: last - first + 1 }, (_, index) => emptyBar(first + index, false));
    return summarize('all', bars, charges, start => bars[start.getFullYear() - first]);
};

/** Valeur de la barre pour la donnée choisie (durée en heures). */
export const getMetricValue = (bar: ChargesSummaryBar, metric: ChargesSummaryMetric): number => {
    switch (metric) {
        case 'count': return bar.count;
        case 'energy': return bar.energy;
        case 'time': return bar.minutes / 60;
    }
};

/** Nombre maximal de graduations au-dessus de 0 (sur le Figma : 0 à 30, tous les 5). */
const MAX_TICKS = 7;
const NICE_FACTORS = [1, 2, 5];

/** Échelle « ronde » qui contient `maxValue` : le plus petit pas de 1, 2 ou 5 × 10ⁿ (au moins 1) qui tient en 7 graduations (ou `maxTicks`). */
export const getChartScale = (maxValue: number, maxTicks: number = MAX_TICKS): ChargesChartScale => {
    for (let magnitude = 1; ; magnitude *= 10) {
        const step = NICE_FACTORS.map(factor => factor * magnitude)
            .find(candidate => Math.ceil(maxValue / candidate) <= maxTicks);
        if (step !== undefined) return { step, max: Math.max(step, Math.ceil(maxValue / step) * step) };
    }
};

/** Graduation de l'axe : abrégée en milliers à partir de 1000 (« 7k », « 1,5k » selon la langue), pour tenir dans la colonne. */
export const formatAxisValue = (value: number, language: string): string =>
    value < 1000 ? String(value) : (value / 1000).toLocaleString(language, { maximumFractionDigits: 1 }) + "k";
