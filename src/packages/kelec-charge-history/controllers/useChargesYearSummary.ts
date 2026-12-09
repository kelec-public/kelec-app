import { useMemo, useState } from "react";
import Charge from "../models/Charge";
import { ChargesSummaryMetric } from "../models/ChargesYearSummary";
import { buildYearSummary, getChargeYears } from "../services/chargesYearSummary";

/**
 * Bilan annuel de l'historique : année et donnée affichées, et le bilan correspondant.
 * `charges` : les charges affichées par l'écran (filtrées, fusionnées si demandé).
 * Par défaut, l'année la plus récente ; si les filtres retirent l'année choisie, on revient à la plus récente.
 */
export function useChargesYearSummary(charges: Charge[]) {
    const [chosenYear, setYear] = useState<number | null>(null);
    const [metric, setMetric] = useState<ChargesSummaryMetric>('count');

    const years = useMemo(() => getChargeYears(charges), [charges]);
    const year = chosenYear !== null && years.includes(chosenYear) ? chosenYear : years[0] ?? new Date().getFullYear();

    const summary = useMemo(() => buildYearSummary(charges, year), [charges, year]);

    return { years, year, setYear, metric, setMetric, summary };
}
