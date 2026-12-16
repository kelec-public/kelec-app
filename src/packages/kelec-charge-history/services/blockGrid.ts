/**
 * Grille de blocs d'une carte personnalisable (carte d'une charge, bilan) : lignes, places et dépôt d'un bloc glissé.
 * Un bloc est petit, moyen ou grand ; les blocs d'une même taille qui se suivent partagent une ligne, jusqu'à une limite.
 */
import { BlockSize, ItemsLayout } from "../models/ChargesHistoryLayout";

export type { BlockSize };

export type GridBlock<T extends string> = { id: T; size: BlockSize };

export type GridRow<T extends string> = { size: BlockSize; ids: T[] };

/** Nombre de blocs au plus par ligne, pour chaque taille (un grand bloc est toujours seul). */
export type RowLimits = Record<BlockSize, number>;

/** Carte en blocs : ordre, masqués et taille de chaque bloc. */
export type BlocksLayout<T extends string> = ItemsLayout<T> & { sizes: Record<T, BlockSize> };

export function gridRows<T extends string>(blocks: readonly GridBlock<T>[], limits: RowLimits): GridRow<T>[] {
    const rows: GridRow<T>[] = [];
    for (const { id, size } of blocks) {
        const last = rows[rows.length - 1];
        if (last?.size === size && last.ids.length < limits[size]) last.ids.push(id);
        else rows.push({ size, ids: [id] });
    }
    return rows;
}

/** Un rectangle, en points, dans la grille : `height` celle du bloc, `rowHeight` celle de sa ligne (son plus haut bloc). */
export type GridRect = { x: number; y: number; width: number; height: number; rowHeight: number };

/**
 * Position de chaque bloc : les blocs d'une ligne se partagent la largeur, la hauteur d'une ligne est
 * celle de son plus haut bloc (`heights` mesurées, 0 tant qu'elles ne le sont pas).
 */
export function gridRects<T extends string>(
    rows: readonly GridRow<T>[],
    heights: Partial<Record<T, number>>,
    width: number,
    gap: number,
): { rects: Partial<Record<T, GridRect>>; height: number } {
    const rects: Partial<Record<T, GridRect>> = {};
    let top = 0;
    rows.forEach(row => {
        const count = row.ids.length;
        const cellWidth = (width - gap * (count - 1)) / count;
        const rowHeight = row.ids.reduce((max, id) => Math.max(max, heights[id] ?? 0), 0);
        row.ids.forEach((id, column) => {
            rects[id] = { x: column * (cellWidth + gap), y: top, width: cellWidth, height: heights[id] ?? 0, rowHeight };
        });
        top += rowHeight + gap;
    });
    return { rects, height: Math.max(0, top - gap) };
}

/** Où déposer le bloc glissé : sa position parmi les blocs de la grille, et sa taille. */
export type GridDropTarget = { index: number; size: BlockSize };

/** Le bloc glissé : sa taille enregistrée, celles qui lui sont permises, et le centre du bloc sous le doigt. */
export type DraggedBlock<T extends string> = {
    id: T;
    ownSize: BlockSize;
    allowed: readonly BlockSize[];
    center: { x: number; y: number };
};

/** La grille : hauteurs mesurées des blocs, largeur, écart entre les blocs, blocs par ligne. */
export type GridMetrics<T extends string> = {
    heights: Partial<Record<T, number>>;
    width: number;
    gap: number;
    limits: RowLimits;
};

/** Écart (en points) à vaincre pour que le bloc glissé change de taille : il ne la change pas pour quelques points. */
const SIZE_CHANGE_PENALTY = 16;

/**
 * Où déposer le bloc glissé : la place dont le centre est le plus proche du centre du bloc sous le doigt.
 * Posé à côté d'un bloc d'une autre taille (ex. un petit bloc à côté d'un bloc moyen seul sur sa ligne), il prend sa taille
 * si elle lui est permise (`allowed`), pour partager sa ligne : le bloc en place se réduit pour lui laisser de la place.
 * Seul sur sa ligne, il garde sa taille enregistrée (`ownSize`). `null` si le bloc n'est pas dans la grille.
 */
export function gridDropTarget<T extends string>(
    blocks: readonly GridBlock<T>[],
    { id, ownSize, allowed, center }: DraggedBlock<T>,
    { heights, width, gap, limits }: GridMetrics<T>,
): GridDropTarget | null {
    const dragged = blocks.find(block => block.id === id);
    if (!dragged) return null;
    const others = blocks.filter(block => block.id !== id);
    let best: GridDropTarget = { index: blocks.indexOf(dragged), size: dragged.size };
    let bestDistance = Infinity;
    for (let index = 0; index <= others.length; index++) {
        for (const size of allowed) {
            const candidate = [...others];
            candidate.splice(index, 0, { id, size });
            const rows = gridRows(candidate, limits);
            // une autre taille, seulement pour rejoindre la ligne d'un voisin
            if (size !== ownSize && rows.find(row => row.ids.includes(id))!.ids.length < 2) continue;
            const rect = gridRects(rows, heights, width, gap).rects[id]!;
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

/** Mêmes blocs affichés, dans le même ordre et aux mêmes tailles (parmi les blocs proposés `shown`). */
export function isSameBlocks<T extends string>(layout: BlocksLayout<T>, other: BlocksLayout<T>, shown: readonly T[]): boolean {
    const order = (card: BlocksLayout<T>) => card.order.filter(id => shown.includes(id) && !card.hidden.includes(id));
    const a = order(layout);
    const b = order(other);
    return a.length === b.length && a.every((id, index) => id === b[index] && layout.sizes[id] === other.sizes[id]);
}
