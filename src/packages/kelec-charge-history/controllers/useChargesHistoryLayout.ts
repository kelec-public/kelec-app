import { useCallback, useEffect, useRef, useState } from "react";
import { ChargesHistoryLayout, defaultChargesHistoryLayout } from "../models/ChargesHistoryLayout";
import { ChargesHistoryLayoutRepository } from "../services/chargesHistoryLayoutRepository";

type Listener = (layout: ChargesHistoryLayout) => void;

/** Écrans montés qui affichent la personnalisation : un changement fait sur la page de réglage les met à jour aussitôt. */
const listeners = new Set<Listener>();

/**
 * Personnalisation de l'écran d'historique (commune à toutes les voitures) : lue à l'ouverture de l'écran,
 * enregistrée à chaque changement (`update`) et partagée avec les autres écrans montés (historique et page de réglage).
 */
export function useChargesHistoryLayout() {
    const [layout, setLayout] = useState<ChargesHistoryLayout>(defaultChargesHistoryLayout);
    const latest = useRef(layout);
    latest.current = layout;
    // changé ici avant la fin de la lecture : la valeur lue ne l'écrase pas
    const hasChanged = useRef(false);

    useEffect(() => {
        let isMounted = true;
        ChargesHistoryLayoutRepository.get().then(stored => {
            if (isMounted && !hasChanged.current) setLayout(stored);
        });
        const listener: Listener = next => {
            hasChanged.current = true;
            setLayout(next);
        };
        listeners.add(listener);
        return () => {
            isMounted = false;
            listeners.delete(listener);
        };
    }, []);

    const update = useCallback((change: (current: ChargesHistoryLayout) => ChargesHistoryLayout) => {
        const next = change(latest.current);
        latest.current = next;
        listeners.forEach(listener => listener(next));
        ChargesHistoryLayoutRepository.save(next);
    }, []);

    return { layout, update };
}

export type ChargesHistoryLayoutController = ReturnType<typeof useChargesHistoryLayout>;
