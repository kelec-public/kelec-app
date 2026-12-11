/** Place prise par un séparateur entre deux stats de la carte d'une charge : le trait et un peu d'air de chaque côté. */
export const STAT_SEPARATOR_SPACE = 1 + 2 * 4;

/**
 * Les stats d'une carte de charge tiennent-elles sur une ligne, séparateurs compris ?
 * `widths` : largeur du contenu de chaque stat (`undefined` tant qu'elle n'est pas mesurée) ; `rowWidth` : 0 si inconnue.
 * Tant que tout n'est pas mesuré (ex. en test), on considère qu'elles tiennent.
 */
export function statsFitOnOneLine(widths: readonly (number | undefined)[], rowWidth: number): boolean {
    if (rowWidth <= 0) return true;
    let needed = (widths.length - 1) * STAT_SEPARATOR_SPACE;
    for (const width of widths) {
        if (width === undefined) return true;
        needed += width;
    }
    return needed <= rowWidth;
}
