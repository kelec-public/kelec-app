import { useCallback, useMemo, useState } from "react";
import { Filter, FilterName } from "../models/Filter";
import { removeFilter as withoutFilter, upsertFilter } from "../services/chargesFilters";
import { ChargesFiltersController } from "./ChargesFiltersContext";

/**
 * Brouillon des filtres de la feuille des filtres : initialisé avec les filtres actifs,
 * appliqué à l'historique seulement avec `apply` (bouton « Appliquer »).
 * Monté à chaque ouverture de la feuille : fermer sans appliquer abandonne le brouillon.
 */
export function useChargesFiltersDraft(appliedFilters: Filter[], onApply: (filters: Filter[]) => void) {
    const [draft, setDraft] = useState<Filter[]>(appliedFilters);
    // change à chaque réinitialisation : les champs, qui gardent leur saisie, sont recréés vides
    const [resetCount, setResetCount] = useState(0);

    const applyFilter = useCallback((filter: Filter) => {
        setDraft(current => upsertFilter(current, filter));
    }, []);

    const removeFilter = useCallback((filterName: FilterName) => {
        setDraft(current => withoutFilter(current, filterName));
    }, []);

    const draftController = useMemo<ChargesFiltersController>(
        () => ({ filters: draft, applyFilter, removeFilter }),
        [draft, applyFilter, removeFilter],
    );

    const reset = useCallback(() => {
        setDraft([]);
        setResetCount(count => count + 1);
    }, []);

    const apply = useCallback(() => onApply(draft), [onApply, draft]);

    return { draftController, resetCount, reset, apply };
}
