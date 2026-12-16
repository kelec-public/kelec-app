import { AppStorage } from "../../kelec-storage/appStorage";
import { CHARGES_SUMMARY_METRICS, ChargesSummaryMetric } from "../models/ChargesYearSummary";

const KEY = 'chargesSummaryMetric';

/** Donnée tracée par le graphique du bilan (`chargesSummaryMetric`), commune à toutes les voitures. */
export const ChargesSummaryMetricRepository = {
    /** `null` si rien n'est enregistré, ou si la valeur n'est plus une donnée connue. */
    async get(): Promise<ChargesSummaryMetric | null> {
        const stored = await AppStorage.getString(KEY);
        return CHARGES_SUMMARY_METRICS.find(metric => metric === stored) ?? null;
    },

    async save(metric: ChargesSummaryMetric): Promise<void> {
        await AppStorage.setString(KEY, metric);
    },
};
