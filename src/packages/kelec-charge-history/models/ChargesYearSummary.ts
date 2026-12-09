/** Valeur tracée par le graphique du bilan : nombre de charges, énergie (kWh) ou durée (heures). */
export type ChargesSummaryMetric = 'count' | 'energy' | 'time';

export const CHARGES_SUMMARY_METRICS: ChargesSummaryMetric[] = ['count', 'energy', 'time'];

/** Totaux d'un mois du bilan. */
export type ChargesSummaryMonth = {
    monthNumber: number; // 0-11
    count: number;
    energy: number; // kWh
    minutes: number;
    isFuture: boolean;
};

/** Bilan d'une année : un élément par mois (janvier à décembre) et les totaux de l'année. */
export type ChargesYearSummary = {
    year: number;
    months: ChargesSummaryMonth[];
    totalCount: number;
    totalEnergy: number; // kWh, arrondi au dixième
    totalMinutes: number;
};

/** Graduations de l'axe vertical : de 0 à `max`, tous les `step`. */
export type ChargesChartScale = {
    step: number;
    max: number;
};
