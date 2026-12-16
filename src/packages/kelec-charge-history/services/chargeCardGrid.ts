import { CHARGE_BLOCK_SIZES, ChargeBlockId, BlockSize, ChargeCardLayout } from "../models/ChargesHistoryLayout";
import { visibleItems } from "./itemsLayout";
import { GridBlock, GridDropTarget, GridRect, GridRow, RowLimits, gridDropTarget, gridRects, gridRows, isSameBlocks } from "./blockGrid";

/** Un bloc affiché dans la carte d'une charge. */
export type CardBlock = GridBlock<ChargeBlockId>;

/**
 * Une ligne de la carte : petits blocs qui se suivent (une ligne de stats, en grille de deux colonnes si elle ne tient pas),
 * deux blocs moyens au plus, ou un grand bloc.
 */
export type CardRow = GridRow<ChargeBlockId>;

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

/** Lignes de la carte : tous les petits blocs qui se suivent (une ligne de stats), deux moyens, un grand. */
export const CHARGE_ROW_LIMITS: RowLimits = { small: Infinity, medium: 2, large: 1 };

export const cardRows = (blocks: readonly CardBlock[]): CardRow[] => gridRows(blocks, CHARGE_ROW_LIMITS);

/** Un rectangle, en points, dans la grille de l'éditeur. */
export type CardRect = GridRect;

export const cardRects = gridRects<ChargeBlockId>;

/** Où déposer le bloc glissé (voir `gridDropTarget`) : il peut prendre une autre de ses tailles pour rejoindre un voisin. */
export function cardDropTarget(
    blocks: readonly CardBlock[],
    id: ChargeBlockId,
    ownSize: BlockSize,
    center: { x: number; y: number },
    heights: Partial<Record<ChargeBlockId, number>>,
    width: number,
    gap: number,
): GridDropTarget | null {
    return gridDropTarget(blocks, { id, ownSize, allowed: CHARGE_BLOCK_SIZES[id], center }, { heights, width, gap, limits: CHARGE_ROW_LIMITS });
}

/** La carte est exactement un modèle (blocs proposés `shown` seulement : un élément V2G absent de l'historique ne compte pas). */
export function isSameCard(layout: ChargeCardLayout, other: ChargeCardLayout, shown: readonly ChargeBlockId[]): boolean {
    return layout.gauge === other.gauge && isSameBlocks(layout, other, shown);
}

/* ------------------------------------ TAILLE ------------------------------------ */

/** Taille d'un bloc dans son menu des tailles : la jauge va de l'anneau (à gauche de la carte) à la barre (un grand bloc). */
export type ResizeStep = BlockSize | 'ring';

/** Tailles proposées pour un bloc, de la plus petite à la plus grande (une seule : pas de bouton de taille). */
export function resizeSteps(id: ChargeBlockId): ResizeStep[] {
    if (id === 'gauge') return ['ring', 'large'];
    return (['small', 'medium', 'large'] as const).filter(size => CHARGE_BLOCK_SIZES[id].includes(size));
}

export function currentStep(layout: ChargeCardLayout, id: ChargeBlockId): ResizeStep {
    if (id !== 'gauge') return layout.sizes[id];
    return layout.gauge === 'ring' ? 'ring' : 'large';
}

/** La carte avec le bloc à cette taille (la jauge : en anneau ou en barre). */
export function applyResize(layout: ChargeCardLayout, id: ChargeBlockId, step: ResizeStep): ChargeCardLayout {
    if (id === 'gauge') return { ...layout, gauge: step === 'ring' ? 'ring' : 'bar' };
    if (step === 'ring') return layout;
    return { ...layout, sizes: { ...layout.sizes, [id]: step } };
}
