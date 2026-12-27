import { useCallback, useEffect, useMemo, useState } from "react";
import { ChargeDetailLayout, DEFAULT_DETAIL_LAYOUT, DetailCardId } from "../models/ChargeDetailLayout";
import { ChargeDetailLayoutRepository } from "../services/chargeDetailLayoutRepository";
import { hideCard, hiddenCards, isDefaultLayout, moveCard, showCard, visibleCards } from "../services/detailGrid";
import { isSameLayout } from "../services/sameLayout";

/**
 * Disposition des cartes du détail d'une charge (commune à toutes les charges) et mode « disposition » :
 * déplacer, masquer, remettre, réinitialiser. En mode disposition, les changements sont un brouillon, enregistré par `save`
 * et abandonné par `stopArranging`. `available` : cartes que cette charge peut afficher.
 */
export function useChargeDetailLayout(available: readonly DetailCardId[]) {
    const [saved, setSaved] = useState<ChargeDetailLayout>(DEFAULT_DETAIL_LAYOUT);
    // brouillon du mode disposition ; `null` hors de ce mode
    const [draft, setDraft] = useState<ChargeDetailLayout | null>(null);
    const layout = draft ?? saved;

    useEffect(() => {
        let isMounted = true;
        ChargeDetailLayoutRepository.get().then(loaded => {
            if (!isMounted) return;
            setSaved(loaded);
            // mode ouvert avant la fin de la lecture, sans rien changer : il part de la disposition lue
            setDraft(current => current === DEFAULT_DETAIL_LAYOUT ? loaded : current);
        });
        return () => {
            isMounted = false;
        };
    }, []);

    const visible = useMemo(() => visibleCards(layout, available), [layout, available]);
    const hidden = useMemo(() => hiddenCards(layout, available), [layout, available]);
    const isDefault = useMemo(() => isDefaultLayout(layout, available), [layout, available]);

    /** Change le brouillon (sans effet hors du mode disposition). */
    const edit = useCallback((change: (current: ChargeDetailLayout) => ChargeDetailLayout) => {
        setDraft(current => current && change(current));
    }, []);

    return {
        visible,
        hidden,
        /** Cette charge s'affiche comme avec la disposition par défaut (rien à réinitialiser). */
        isDefault,
        isArranging: draft !== null,
        /** Le brouillon diffère de la disposition enregistrée. */
        isDirty: draft !== null && !isSameLayout(draft, saved),
        startArranging: () => setDraft(saved),
        /** Quitte le mode disposition ; un brouillon non enregistré est perdu. */
        stopArranging: () => setDraft(null),
        save: () => {
            setSaved(layout);
            ChargeDetailLayoutRepository.save(layout);
        },
        /** La carte prend la place `toIndex` parmi les cartes affichées. */
        move: useCallback((id: DetailCardId, toIndex: number) => edit(current => {
            const shown = visibleCards(current, available);
            if (shown.indexOf(id) === toIndex) return current;
            return { ...current, order: moveCard(current.order, shown, id, toIndex) };
        }), [available, edit]),
        hide: useCallback((id: DetailCardId) => edit(current => hideCard(current, id)), [edit]),
        show: useCallback((id: DetailCardId) => edit(current => showCard(current, id)), [edit]),
        reset: useCallback(() => edit(() => ({ order: [...DEFAULT_DETAIL_LAYOUT.order], hidden: [] })), [edit]),
    };
}

export type ChargeDetailLayoutController = ReturnType<typeof useChargeDetailLayout>;
