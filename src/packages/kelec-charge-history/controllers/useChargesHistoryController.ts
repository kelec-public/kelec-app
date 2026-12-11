import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import MainContext from "../../../lib/Contexts/MainContext";
import CarsViewContext from "../../../lib/Contexts/CarsViewContext";
import ChargesHistory from "../models/ChargesHistory";
import { Filter, FilterName } from "../models/Filter";
import { removeFilter as withoutFilter, upsertFilter } from "../services/chargesFilters";
import { buildChargeMonths, countMonths, getMonthKeys, selectCharges } from "../services/chargeMonths";
import { exportCharges } from "../services/chargesExport";
import { ChargesFiltersController } from "./ChargesFiltersContext";
import { ChargeCosts } from "../models/ChargeCosts";
import { useChargesHistory } from "./ChargesHistoryProvider";

/** Nombre de mois affichés à l'ouverture et après un changement de tri. */
const INITIAL_MONTHS = 2;

/**
 * État et actions de l'écran d'historique : filtres, tri, pagination par mois,
 * feuilles modales et export (avec le coût des charges s'il y a des tarifs).
 */
export function useChargesHistoryController(history: ChargesHistory, costs: ChargeCosts | null, dcThresholdKw: number) {
    const { appPreferences } = useContext(MainContext);
    const { handleModalAnim } = useContext(CarsViewContext);
    const { edits } = useChargesHistory();

    const [sortDesc, setSortDesc] = useState(true);
    const [filters, setFilters] = useState<Filter[]>([]);
    const [displayedMonths, setDisplayedMonths] = useState(INITIAL_MONTHS);
    const [isOptionsOpen, setIsOptionsOpen] = useState(false);
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);

    /* ---------------------------------- DATA ---------------------------------- */

    const months = useMemo(
        () => buildChargeMonths(history.getCharges(), filters, {
            merge: appPreferences.mergeCharges,
            sortDesc,
            monthLimit: displayedMonths,
            dcThresholdKw,
        }),
        [history, filters, sortDesc, displayedMonths, appPreferences.mergeCharges, dcThresholdKw],
    );

    // toutes les charges affichées, dans l'ordre du tri (sans pagination) : bilan annuel, position des mois
    const selectedCharges = useMemo(
        () => selectCharges(history.getCharges(), filters, { merge: appPreferences.mergeCharges, sortDesc, dcThresholdKw }),
        [history, filters, sortDesc, appPreferences.mergeCharges, dcThresholdKw],
    );
    const monthKeys = useMemo(() => getMonthKeys(selectedCharges), [selectedCharges]);

    const hasMoreMonths = useMemo(
        () => displayedMonths < countMonths(history.getCharges(), filters, appPreferences.mergeCharges, dcThresholdKw),
        [history, filters, displayedMonths, appPreferences.mergeCharges, dcThresholdKw],
    );

    /* ----------------------------- MOIS DÉPLIÉS ------------------------------ */

    const [expandedMonths, setExpandedMonths] = useState<ReadonlySet<string>>(new Set());
    /** Mois vers lequel la liste doit défiler (nouvel objet à chaque demande, même pour le même mois). */
    const [focusRequest, setFocusRequest] = useState<{ monthYear: string } | null>(null);

    // le premier mois de la liste est déplié (à l'ouverture, et quand il change : tri, filtres)
    const firstMonthKey = months[0]?.monthYear;
    useEffect(() => {
        if (firstMonthKey === undefined) return;
        setExpandedMonths(current => current.has(firstMonthKey) ? current : new Set(current).add(firstMonthKey));
    }, [firstMonthKey]);

    // un mois retiré par les filtres revient replié (comme avant, quand l'état était dans la section du mois)
    useEffect(() => {
        setExpandedMonths(current => [...current].every(key => monthKeys.includes(key))
            ? current
            : new Set([...current].filter(key => monthKeys.includes(key))));
    }, [monthKeys]);

    const toggleMonth = useCallback((monthYear: string) => {
        setExpandedMonths(current => {
            const next = new Set(current);
            if (!next.delete(monthYear)) next.add(monthYear);
            return next;
        });
    }, []);

    /**
     * Barre du bilan touchée : replie tous les mois, déplie celui-ci et demande d'y défiler.
     * S'il n'est pas encore chargé (pagination), on charge la liste jusqu'à lui.
     */
    const focusMonth = useCallback((monthYear: string) => {
        const index = monthKeys.indexOf(monthYear);
        if (index === -1) return;
        setExpandedMonths(new Set([monthYear]));
        setDisplayedMonths(count => Math.max(count, index + 1));
        setFocusRequest({ monthYear });
    }, [monthKeys]);

    /* --------------------------------- FILTRES -------------------------------- */

    const applyFilter = useCallback((filter: Filter) => {
        setFilters(current => upsertFilter(current, filter));
    }, []);

    const removeFilter = useCallback((filterName: FilterName) => {
        setFilters(current => withoutFilter(current, filterName));
    }, []);

    const filtersController = useMemo<ChargesFiltersController>(
        () => ({ filters, applyFilter, removeFilter }),
        [filters, applyFilter, removeFilter],
    );

    /* ------------------------------ LISTE & TRI ------------------------------- */

    const loadMoreMonths = useCallback(() => {
        setDisplayedMonths(count => count + 1);
    }, []);

    const toggleSort = useCallback(() => {
        setSortDesc(desc => !desc);
        setDisplayedMonths(INITIAL_MONTHS);
    }, []);

    const exportFilteredCharges = useCallback(async () => {
        const toExport = selectCharges(history.getCharges(), filters, {
            merge: appPreferences.mergeCharges,
            sortDesc,
            dcThresholdKw,
        });
        await exportCharges(toExport, costs, edits);
    }, [history, filters, sortDesc, appPreferences.mergeCharges, costs, edits, dcThresholdKw]);

    /* --------------------------------- MODALES -------------------------------- */

    const openOptions = useCallback(() => {
        setIsOptionsOpen(true);
        handleModalAnim(true);
    }, [handleModalAnim]);

    const closeOptions = useCallback(() => {
        setIsOptionsOpen(false);
        handleModalAnim(false);
    }, [handleModalAnim]);

    const openFilters = useCallback(() => {
        setIsFiltersOpen(true);
        handleModalAnim(true);
    }, [handleModalAnim]);

    const closeFilters = useCallback(() => {
        setIsFiltersOpen(false);
        handleModalAnim(false);
    }, [handleModalAnim]);

    /** « Appliquer » de la feuille des filtres : remplace les filtres actifs et ferme la feuille. */
    const confirmFilters = useCallback((next: Filter[]) => {
        setFilters(next);
        closeFilters();
    }, [closeFilters]);

    return {
        months,
        selectedCharges,
        hasMoreMonths,
        expandedMonths,
        toggleMonth,
        focusMonth,
        focusRequest,
        sortDesc,
        filtersController,
        isOptionsOpen,
        isFiltersOpen,
        loadMoreMonths,
        toggleSort,
        exportFilteredCharges,
        openOptions,
        closeOptions,
        openFilters,
        closeFilters,
        confirmFilters,
    };
}
