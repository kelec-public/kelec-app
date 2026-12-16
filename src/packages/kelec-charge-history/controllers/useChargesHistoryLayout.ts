import { useCallback, useEffect, useRef, useState } from "react";
import { ChargesHistoryLayout, defaultChargesHistoryLayout } from "../models/ChargesHistoryLayout";
import { ChargesHistoryLayoutRepository } from "../services/chargesHistoryLayoutRepository";

type Listener = (layout: ChargesHistoryLayout) => void;

/** Écrans montés qui affichent la personnalisation : un changement fait sur la page de réglage les met à jour aussitôt. */
const listeners = new Set<Listener>();

/**
 * Dernière personnalisation lue ou enregistrée, gardée en mémoire : un écran qui s'ouvre l'affiche tout de suite,
 * sans montrer d'abord l'historique par défaut le temps de la lecture du stockage.
 */
let cached: ChargesHistoryLayout | null = null;

/** Lit la personnalisation du stockage et la garde en mémoire. */
async function readLayout(): Promise<ChargesHistoryLayout> {
    const stored = await ChargesHistoryLayoutRepository.get();
    cached = stored;
    return stored;
}

/**
 * Lit la personnalisation à l'avance (ex. depuis la carte « Charges » de la page voiture) : à l'ouverture de l'historique,
 * elle est déjà en mémoire.
 */
export function preloadChargesHistoryLayout(): void {
    if (cached === null) readLayout().catch(() => undefined);
}

/**
 * Personnalisation de l'écran d'historique (commune à toutes les voitures) : celle en mémoire s'il y en a une, relue à
 * l'ouverture de l'écran, enregistrée à chaque changement (`update`) et partagée avec les autres écrans montés
 * (historique et page de réglage). `isLoaded` : faux tant qu'aucune n'a été lue (ne pas afficher l'historique par défaut).
 */
export function useChargesHistoryLayout() {
    const [layout, setLayout] = useState<ChargesHistoryLayout | null>(cached);
    const latest = useRef(layout ?? defaultChargesHistoryLayout());
    latest.current = layout ?? defaultChargesHistoryLayout();
    // changé ici avant la fin de la lecture : la valeur lue ne l'écrase pas
    const hasChanged = useRef(false);

    useEffect(() => {
        let isMounted = true;
        readLayout()
            .catch(() => defaultChargesHistoryLayout())
            .then(stored => {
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
        cached = next;
        listeners.forEach(listener => listener(next));
        ChargesHistoryLayoutRepository.save(next);
    }, []);

    return { layout: layout ?? defaultChargesHistoryLayout(), isLoaded: layout !== null, update };
}

export type ChargesHistoryLayoutController = ReturnType<typeof useChargesHistoryLayout>;
