import { useMemo } from "react";
import { useChargesLayout } from "../controllers/ChargesLayoutContext";
import { Styles, scaleTextStyles } from "../services/cardTextScale";

/**
 * Taille des textes et des icônes des cartes de l'historique (personnalisation `textScale`), par-dessus celle du système :
 * les textes suivent déjà la taille du système, ce facteur s'y ajoute ; les icônes et leurs pastilles le suivent aussi,
 * pour rester à l'échelle des textes.
 */
export function useCardScale(): { scale: number; size: (base: number) => number } {
    const { textScale } = useChargesLayout();
    return useMemo(() => ({ scale: textScale, size: (base: number) => Math.round(base * textScale * 2) / 2 }), [textScale]);
}

/** `styles` aux textes à la taille des cartes (voir `useCardScale`). */
export function useScaledStyles<S extends Styles>(styles: S): S {
    const { scale } = useCardScale();
    return useMemo(() => scaleTextStyles(styles, scale), [styles, scale]);
}
