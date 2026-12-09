import { useMemo, useState } from "react";
import Charge from "../models/Charge";
import { ALL_YEARS, ChargesSummaryMetric, ChargesSummaryPeriod } from "../models/ChargesYearSummary";
import { buildAllYearsSummary, buildYearSummary, canShowAllYears, getChargeYears } from "../services/chargesYearSummary";

/**
 * Bilan de l'historique : période (une année, ou « depuis le début ») et donnée affichées, et le bilan correspondant.
 * `charges` : les charges affichées par l'écran (filtrées, fusionnées si demandé).
 * Par défaut, l'année la plus récente. Si les filtres retirent la période choisie (son année, ou la deuxième année
 * qui rendait « depuis le début » possible), on revient à l'année la plus récente.
 */
export function useChargesYearSummary(charges: Charge[]) {
    const [chosenPeriod, setChosenPeriod] = useState<ChargesSummaryPeriod | null>(null);
    const [metric, setMetric] = useState<ChargesSummaryMetric>('count');

    const years = useMemo(() => getChargeYears(charges), [charges]);
    /** Choix proposés : « depuis le début » (s'il y a au moins deux années), puis les années, de la plus récente. */
    const periods = useMemo<ChargesSummaryPeriod[]>(
        () => canShowAllYears(years) ? [ALL_YEARS, ...years] : years,
        [years],
    );
    const period = chosenPeriod !== null && periods.includes(chosenPeriod)
        ? chosenPeriod
        : years[0] ?? new Date().getFullYear();

    const summary = useMemo(
        () => period === ALL_YEARS ? buildAllYearsSummary(charges) : buildYearSummary(charges, period),
        [charges, period],
    );

    return { periods, period, setPeriod: setChosenPeriod, metric, setMetric, summary };
}
