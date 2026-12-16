import { CHARGE_BLOCK_SIZES, ChargeBlockId, ChargeBlockSize, ChargeCardLayout } from "../models/ChargesHistoryLayout";
import { visibleItems } from "./itemsLayout";

/** Un bloc affiché dans la carte d'une charge. */
export type CardBlock = { id: ChargeBlockId; size: ChargeBlockSize };

/**
 * Une ligne de la carte : petits blocs qui se suivent (une ligne de stats, en grille de deux colonnes si elle ne tient pas),
 * deux blocs moyens au plus, ou un grand bloc.
 */
export type CardRow = { size: ChargeBlockSize; ids: ChargeBlockId[] };

/**
 * Blocs de la grille de la carte, dans l'ordre : affichés, que la charge connaît (`available`).
 * La jauge en anneau n'en fait pas partie (elle est à gauche de la carte).
 */
export function cardBlocks(layout: ChargeCardLayout, available: readonly ChargeBlockId[]): CardBlock[] {
    return visibleItems(layout, available)
        .filter(id => id !== 'gauge' || layout.gauge === 'bar')
        .map(id => ({ id, size: layout.sizes[id] }));
}

/** L'anneau est affiché à gauche de la carte. */
export const showsRing = (layout: ChargeCardLayout): boolean => layout.gauge === 'ring' && !layout.hidden.includes('gauge');

export function cardRows(blocks: readonly CardBlock[]): CardRow[] {
    const rows: CardRow[] = [];
    for (const { id, size } of blocks) {
        const last = rows[rows.length - 1];
        const joins = last?.size === size && (size === 'small' || (size === 'medium' && last.ids.length < 2));
        if (joins) last.ids.push(id);
        else rows.push({ size, ids: [id] });
    }
    return rows;
}

/** Un rectangle, en points, dans la grille de l'éditeur. */
export type CardRect = { x: number; y: number; width: number; height: number };

/**
 * Position de chaque bloc dans l'éditeur : les blocs d'une ligne se partagent la largeur, la hauteur d'une ligne est
 * celle de son plus haut bloc (`heights` mesurées, 0 tant qu'elles ne le sont pas).
 */
export function cardRects(
    rows: readonly CardRow[],
    heights: Partial<Record<ChargeBlockId, number>>,
    width: number,
    gap: number,
): { rects: Partial<Record<ChargeBlockId, CardRect>>; height: number } {
    const rects: Partial<Record<ChargeBlockId, CardRect>> = {};
    let top = 0;
    rows.forEach(row => {
        const count = row.ids.length;
        const cellWidth = (width - gap * (count - 1)) / count;
        const rowHeight = row.ids.reduce((max, id) => Math.max(max, heights[id] ?? 0), 0);
        row.ids.forEach((id, column) => {
            rects[id] = { x: column * (cellWidth + gap), y: top, width: cellWidth, height: heights[id] ?? 0 };
        });
        top += rowHeight + gap;
    });
    return { rects, height: Math.max(0, top - gap) };
}

/** Où déposer le bloc glissé : sa position parmi les blocs de la grille, et sa taille. */
export type CardDropTarget = { index: number; size: ChargeBlockSize };

/** Écart (en points) à vaincre pour que le bloc glissé change de taille : il ne la change pas pour quelques points. */
const SIZE_CHANGE_PENALTY = 16;

/**
 * Où déposer le bloc glissé : la place dont le centre est le plus proche du centre du bloc sous le doigt.
 * Posé à côté d'un bloc d'une autre taille (ex. un petit bloc à côté d'un bloc moyen seul sur sa ligne), il prend sa taille
 * si elle lui est permise, pour partager sa ligne : le bloc en place se réduit pour lui laisser la moitié.
 * Seul sur sa ligne, il garde sa taille enregistrée (`ownSize`). `null` si le bloc n'est pas dans la grille.
 */
export function cardDropTarget(
    blocks: readonly CardBlock[],
    id: ChargeBlockId,
    ownSize: ChargeBlockSize,
    center: { x: number; y: number },
    heights: Partial<Record<ChargeBlockId, number>>,
    width: number,
    gap: number,
): CardDropTarget | null {
    const dragged = blocks.find(block => block.id === id);
    if (!dragged) return null;
    const others = blocks.filter(block => block.id !== id);
    let best: CardDropTarget = { index: blocks.indexOf(dragged), size: dragged.size };
    let bestDistance = Infinity;
    for (let index = 0; index <= others.length; index++) {
        for (const size of CHARGE_BLOCK_SIZES[id]) {
            const candidate = [...others];
            candidate.splice(index, 0, { id, size });
            const rows = cardRows(candidate);
            // une autre taille, seulement pour rejoindre la ligne d'un voisin
            if (size !== ownSize && rows.find(row => row.ids.includes(id))!.ids.length < 2) continue;
            const rect = cardRects(rows, heights, width, gap).rects[id]!;
            const distance = Math.hypot(rect.x + rect.width / 2 - center.x, rect.y + rect.height / 2 - center.y)
                + (size === ownSize ? 0 : SIZE_CHANGE_PENALTY);
            if (distance < bestDistance) {
                bestDistance = distance;
                best = { index, size };
            }
        }
    }
    return best;
}

/** La carte est exactement un modèle (blocs proposés `shown` seulement : un élément V2G absent de l'historique ne compte pas). */
export function isSameCard(layout: ChargeCardLayout, other: ChargeCardLayout, shown: readonly ChargeBlockId[]): boolean {
    const order = (card: ChargeCardLayout) => card.order.filter(id => shown.includes(id) && !card.hidden.includes(id));
    const a = order(layout);
    const b = order(other);
    return layout.gauge === other.gauge
        && a.length === b.length
        && a.every((id, index) => id === b[index] && layout.sizes[id] === other.sizes[id]);
}

/* ------------------------------------ TAILLE ------------------------------------ */

/** Taille d'un bloc dans son menu des tailles : la jauge va de l'anneau (à gauche de la carte) à la barre (un grand bloc). */
export type ResizeStep = ChargeBlockSize | 'ring';

/** Tailles proposées pour un bloc, de la plus petite à la plus grande (une seule : pas de bouton de taille). */
export function resizeSteps(id: ChargeBlockId): ResizeStep[] {
    if (id === 'gauge') return ['ring', 'large'];
    return (['small', 'medium', 'large'] as const).filter(size => CHARGE_BLOCK_SIZES[id].includes(size));
}

export const currentStep = (layout: ChargeCardLayout, id: ChargeBlockId): ResizeStep =>
    id === 'gauge' ? (layout.gauge === 'ring' ? 'ring' : 'large') : layout.sizes[id];

/** La carte avec le bloc à cette taille (la jauge : en anneau ou en barre). */
export function applyResize(layout: ChargeCardLayout, id: ChargeBlockId, step: ResizeStep): ChargeCardLayout {
    if (id === 'gauge') return { ...layout, gauge: step === 'ring' ? 'ring' : 'bar' };
    if (step === 'ring') return layout;
    return { ...layout, sizes: { ...layout.sizes, [id]: step } };
}
