import {
    ChargeDetailLayout, DEFAULT_DETAIL_LAYOUT, DETAIL_CARD_SIZES, DetailCardId, isDetailCardId,
} from "../models/ChargeDetailLayout";

/** Nombre de colonnes de la grille : une petite carte en occupe une, une grande toutes. */
export const GRID_COLUMNS = 2;

/** Place d'une carte dans la grille (en cellules). */
export type GridSlot = {
    id: DetailCardId;
    row: number;
    column: number;
    span: number;
};

/**
 * Disposition lue du stockage, rendue valide : identifiants inconnus et doublons retirés,
 * cartes absentes (ajoutées depuis à l'app) remises à la fin.
 */
export function normalizeLayout(stored: unknown): ChargeDetailLayout {
    if (typeof stored !== 'object' || stored === null) return { ...DEFAULT_DETAIL_LAYOUT, order: [...DEFAULT_DETAIL_LAYOUT.order] };
    const { order, hidden } = stored as { order?: unknown; hidden?: unknown };
    const known = (Array.isArray(order) ? order : []).filter(isDetailCardId);
    const unique = known.filter((id, index) => known.indexOf(id) === index);
    const missing = DEFAULT_DETAIL_LAYOUT.order.filter(id => !unique.includes(id));
    const hiddenIds = (Array.isArray(hidden) ? hidden : []).filter(isDetailCardId);
    return { order: [...unique, ...missing], hidden: hiddenIds.filter((id, index) => hiddenIds.indexOf(id) === index) };
}

/** Cartes affichées, dans l'ordre : ni masquées, ni absentes de cette charge. */
export function visibleCards(layout: ChargeDetailLayout, available: readonly DetailCardId[]): DetailCardId[] {
    return layout.order.filter(id => available.includes(id) && !layout.hidden.includes(id));
}

/** Cartes masquées que cette charge pourrait afficher (à proposer pour les remettre). */
export function hiddenCards(layout: ChargeDetailLayout, available: readonly DetailCardId[]): DetailCardId[] {
    return layout.order.filter(id => available.includes(id) && layout.hidden.includes(id));
}

/**
 * La charge s'affiche comme avec la disposition par défaut : aucune carte masquée, et ses cartes dans l'ordre par défaut.
 * Un déplacement qui ne touche que des cartes absentes de cette charge ne compte pas (une réinitialisation n'y changerait rien).
 */
export function isDefaultLayout(layout: ChargeDetailLayout, available: readonly DetailCardId[]): boolean {
    const shown = visibleCards(layout, available);
    const byDefault = DEFAULT_DETAIL_LAYOUT.order.filter(id => available.includes(id));
    return shown.length === byDefault.length && shown.every((id, index) => id === byDefault[index]);
}

/**
 * Place les cartes dans la grille, dans l'ordre, chacune dans la première place libre où elle tient (comme les widgets iOS) :
 * une petite carte peut donc combler le trou laissé à côté d'une autre petite carte, avant une grande.
 */
export function packGrid(ids: readonly DetailCardId[], columns = GRID_COLUMNS): GridSlot[] {
    const taken: boolean[][] = [];
    const isFree = (row: number, column: number, span: number) => {
        for (let c = column; c < column + span; c++) {
            if (taken[row]?.[c]) return false;
        }
        return true;
    };
    return ids.map(id => {
        const span = DETAIL_CARD_SIZES[id] === 'large' ? columns : 1;
        for (let row = 0; ; row++) {
            for (let column = 0; column + span <= columns; column++) {
                if (!isFree(row, column, span)) continue;
                taken[row] = taken[row] ?? [];
                for (let c = column; c < column + span; c++) taken[row][c] = true;
                return { id, row, column, span };
            }
        }
    });
}

/**
 * Déplace une carte affichée à la position `toIndex` parmi les cartes affichées (`visible`).
 * Les cartes masquées ou absentes de la charge gardent leur place dans l'ordre complet.
 */
export function moveCard(order: readonly DetailCardId[], visible: readonly DetailCardId[], id: DetailCardId, toIndex: number): DetailCardId[] {
    const from = visible.indexOf(id);
    if (from < 0) return [...order];
    const moved = visible.filter(other => other !== id);
    moved.splice(Math.max(0, Math.min(toIndex, moved.length)), 0, id);
    // les places des cartes affichées dans l'ordre complet sont reprises, dans le nouvel ordre
    let next = 0;
    return order.map(other => visible.includes(other) ? moved[next++] : other);
}

export function hideCard(layout: ChargeDetailLayout, id: DetailCardId): ChargeDetailLayout {
    return layout.hidden.includes(id) ? layout : { ...layout, hidden: [...layout.hidden, id] };
}

export function showCard(layout: ChargeDetailLayout, id: DetailCardId): ChargeDetailLayout {
    return { ...layout, hidden: layout.hidden.filter(other => other !== id) };
}

/** Un rectangle, en points, dans la grille. */
export type GridRect = { x: number; y: number; width: number; height: number };

/**
 * Position de chaque carte : largeur d'après la grille, hauteur mesurée (`heights`, 0 tant qu'elle ne l'est pas).
 * La hauteur d'une ligne est celle de sa plus haute carte.
 */
export function gridRects(
    slots: readonly GridSlot[],
    heights: Partial<Record<DetailCardId, number>>,
    width: number,
    gap: number,
    columns = GRID_COLUMNS,
): { rects: Record<string, GridRect>; height: number } {
    const cellWidth = (width - gap * (columns - 1)) / columns;
    const rowCount = slots.reduce((max, slot) => Math.max(max, slot.row + 1), 0);
    const rowHeights = Array.from({ length: rowCount }, (_, row) =>
        slots.filter(slot => slot.row === row).reduce((max, slot) => Math.max(max, heights[slot.id] ?? 0), 0));
    const rowTops: number[] = [];
    let top = 0;
    rowHeights.forEach((rowHeight, row) => {
        rowTops[row] = top;
        top += rowHeight + gap;
    });
    const rects: Record<string, GridRect> = {};
    for (const slot of slots) {
        rects[slot.id] = {
            x: slot.column * (cellWidth + gap),
            y: rowTops[slot.row],
            width: cellWidth * slot.span + gap * (slot.span - 1),
            height: heights[slot.id] ?? 0,
        };
    }
    return { rects, height: Math.max(0, top - gap) };
}

/**
 * Position, parmi les cartes affichées, où déposer la carte glissée : celle où le centre de sa place
 * est le plus proche du centre de la carte sous le doigt.
 */
export function dropIndex(
    visible: readonly DetailCardId[],
    id: DetailCardId,
    center: { x: number; y: number },
    heights: Partial<Record<DetailCardId, number>>,
    width: number,
    gap: number,
): number {
    let best = visible.indexOf(id);
    let bestDistance = Infinity;
    const others = visible.filter(other => other !== id);
    for (let index = 0; index <= others.length; index++) {
        const candidate = [...others];
        candidate.splice(index, 0, id);
        const rect = gridRects(packGrid(candidate), heights, width, gap).rects[id];
        const distance = Math.hypot(rect.x + rect.width / 2 - center.x, rect.y + rect.height / 2 - center.y);
        if (distance < bestDistance) {
            bestDistance = distance;
            best = index;
        }
    }
    return best;
}
