/** Valeur tracée par le graphique du bilan : nombre de charges, énergie (kWh) ou durée (heures). */
export type ChargesSummaryMetric = 'count' | 'energy' | 'time';

export const CHARGES_SUMMARY_METRICS: ChargesSummaryMetric[] = ['count', 'energy', 'time'];

/** Période du bilan : une année (une barre par mois) ou tout l'historique, `'all'` (une barre par année). */
export type ChargesSummaryPeriod = number | typeof ALL_YEARS;

export const ALL_YEARS = 'all' as const;

/** Totaux d'une barre du bilan : un mois (`key` : 0-11) ou une année (`key` : l'année). */
export type ChargesSummaryBar = {
    key: number;
    count: number;
    energy: number; // kWh
    minutes: number;
    isFuture: boolean;
};

/** Bilan d'une période : ses barres (dans l'ordre chronologique) et ses totaux. */
export type ChargesSummary = {
    period: ChargesSummaryPeriod;
    bars: ChargesSummaryBar[];
    totalCount: number;
    totalEnergy: number; // kWh, arrondi au dixième
    totalMinutes: number;
};

/** Graduations de l'axe vertical : de 0 à `max`, tous les `step`. */
export type ChargesChartScale = {
    step: number;
    max: number;
};
