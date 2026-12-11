import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChargeDetailLayout, DEFAULT_DETAIL_LAYOUT, DetailCardId } from "../models/ChargeDetailLayout";
import { ChargeDetailLayoutRepository } from "../services/chargeDetailLayoutRepository";
import { hideCard, hiddenCards, isDefaultLayout, moveCard, showCard, visibleCards } from "../services/detailGrid";

/**
 * Disposition des cartes du détail d'une charge (commune à toutes les charges) et mode « disposition » :
 * déplacer (`move` pendant le glissement, enregistré au dépôt par `drop`), masquer, remettre, réinitialiser.
 * `available` : cartes que cette charge peut afficher.
 */
export function useChargeDetailLayout(available: readonly DetailCardId[]) {
    const [layout, setLayout] = useState<ChargeDetailLayout>(DEFAULT_DETAIL_LAYOUT);
    const [isArranging, setIsArranging] = useState(false);
    const isMounted = useRef(true);
    // dernière disposition, pour l'enregistrer au dépôt sans dépendre d'un rendu
    const latest = useRef(layout);
    latest.current = layout;

    useEffect(() => {
        isMounted.current = true;
        ChargeDetailLayoutRepository.get().then(loaded => {
            if (isMounted.current) setLayout(loaded);
        });
        return () => {
            isMounted.current = false;
        };
    }, []);

    const visible = useMemo(() => visibleCards(layout, available), [layout, available]);
    const hidden = useMemo(() => hiddenCards(layout, available), [layout, available]);
    const isDefault = useMemo(() => isDefaultLayout(layout, available), [layout, available]);

    const persist = useCallback((next: ChargeDetailLayout) => {
        latest.current = next;
        setLayout(next);
        ChargeDetailLayoutRepository.save(next);
    }, []);

    /** Pendant le glissement : la carte prend la place `toIndex` parmi les cartes affichées (pas encore enregistré). */
    const move = useCallback((id: DetailCardId, toIndex: number) => {
        setLayout(current => {
            const shown = visibleCards(current, available);
            if (shown.indexOf(id) === toIndex) return current;
            const next = { ...current, order: moveCard(current.order, shown, id, toIndex) };
            latest.current = next;
            return next;
        });
    }, [available]);

    /** Carte déposée : la disposition est enregistrée. */
    const drop = useCallback(() => persist(latest.current), [persist]);

    return {
        visible,
        hidden,
        /** Cette charge s'affiche comme avec la disposition par défaut (rien à réinitialiser). */
        isDefault,
        isArranging,
        startArranging: useCallback(() => setIsArranging(true), []),
        stopArranging: useCallback(() => setIsArranging(false), []),
        move,
        drop,
        hide: useCallback((id: DetailCardId) => persist(hideCard(latest.current, id)), [persist]),
        show: useCallback((id: DetailCardId) => persist(showCard(latest.current, id)), [persist]),
        reset: useCallback(() => persist({ order: [...DEFAULT_DETAIL_LAYOUT.order], hidden: [] }), [persist]),
    };
}

export type ChargeDetailLayoutController = ReturnType<typeof useChargeDetailLayout>;
