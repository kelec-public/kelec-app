import { useCallback, useEffect, useMemo, useState } from "react";
import Charge from "../models/Charge";
import { ALL_YEARS, ChargesSummaryMetric, ChargesSummaryPeriod } from "../models/ChargesYearSummary";
import { ChargesSummaryMetricRepository } from "../services/chargesSummaryMetricRepository";
import { buildAllYearsSummary, buildYearSummary, canShowAllYears, getChargeYears } from "../services/chargesYearSummary";
import { buildSummaryStats, chargesOfPeriod } from "../services/chargesSummaryStats";

/**
 * Bilan de l'historique : période (une année, ou « depuis le début ») et donnée affichées, et le bilan correspondant.
 * `charges` : les charges affichées par l'écran (filtrées, fusionnées si demandé).
 * Par défaut, l'année la plus récente. Si les filtres retirent la période choisie (son année, ou la deuxième année
 * qui rendait « depuis le début » possible), on revient à l'année la plus récente.
 * La donnée choisie est enregistrée (commune à toutes les voitures) et reprise à la prochaine ouverture.
 * `stats` : les chiffres des blocs du bilan pour la période (coût avec `costOf`, AC / DC selon `dcThresholdKw`).
 */
export function useChargesYearSummary(
    charges: Charge[],
    costOf: ((charge: Charge) => number | null) | null = null,
    dcThresholdKw: number = Charge.DC_THRESHOLD_KW,
) {
    const [chosenPeriod, setChosenPeriod] = useState<ChargesSummaryPeriod | null>(null);
    // donnée tracée : celle enregistrée, puis celle choisie (`setMetric`)
    const [shownMetric, setShownMetric] = useState<ChargesSummaryMetric>('count');
    // l'utilisateur a choisi avant la fin de la lecture : la valeur enregistrée ne l'écrase pas
    const [hasChosenMetric, setHasChosenMetric] = useState(false);

    useEffect(() => {
        if (hasChosenMetric) return;
        let isMounted = true;
        ChargesSummaryMetricRepository.get().then(stored => {
            if (isMounted && stored !== null) setShownMetric(stored);
        });
        return () => {
            isMounted = false;
        };
    }, [hasChosenMetric]);

    const setMetric = useCallback((next: ChargesSummaryMetric) => {
        setHasChosenMetric(true);
        setShownMetric(next);
        ChargesSummaryMetricRepository.save(next);
    }, []);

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

    const stats = useMemo(
        () => buildSummaryStats(chargesOfPeriod(charges, period), costOf, dcThresholdKw),
        [charges, period, costOf, dcThresholdKw],
    );

    return { periods, period, setPeriod: setChosenPeriod, metric: shownMetric, setMetric, summary, stats };
}
