import { useCallback } from "react";
import { usePreferences } from "../../kelec-preferences";
import ChargesMonthView from "../../../lib/appPreferences/interface/chargesMonthView";

/**
 * Vue des mois dépliés (calendrier ou barres par jour), commune à tous les mois de l'historique.
 * Enregistrée dans les préférences : retrouvée à la prochaine ouverture.
 */
export function useChargesMonthView() {
    const { preferences, update } = usePreferences();
    const setView = useCallback((view: ChargesMonthView) => {
        if (view !== preferences.chargesMonthView) update({ chargesMonthView: view });
    }, [preferences.chargesMonthView, update]);

    return { view: preferences.chargesMonthView, setView };
}
