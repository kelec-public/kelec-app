import { useCallback, useState } from "react";
import ChargesMonthView from "../../../lib/appPreferences/interface/chargesMonthView";
import { ChargesHistoryLayout } from "../models/ChargesHistoryLayout";
import { isSameLayout } from "../services/sameLayout";
import { useChargesHistoryLayout } from "./useChargesHistoryLayout";
import { useChargesMonthView } from "./useChargesMonthView";

/**
 * Brouillon de la personnalisation de l'historique, vue des mois (préférence) comprise : rien n'est enregistré ni appliqué
 * à l'historique avant `save`.
 */
export function useChargesHistoryLayoutDraft() {
    const { layout: savedLayout, update: persist } = useChargesHistoryLayout();
    const { view: savedView, setView: persistView } = useChargesMonthView();
    const [draft, setDraft] = useState<ChargesHistoryLayout | null>(null);
    const [draftView, setDraftView] = useState<ChargesMonthView | null>(null);
    const layout = draft ?? savedLayout;
    const view = draftView ?? savedView;

    const update = useCallback((change: (current: ChargesHistoryLayout) => ChargesHistoryLayout) => {
        setDraft(current => change(current ?? savedLayout));
    }, [savedLayout]);

    const save = () => {
        persist(() => layout);
        persistView(view);
    };

    return { layout, view, update, setView: setDraftView, isDirty: view !== savedView || !isSameLayout(layout, savedLayout), save };
}
