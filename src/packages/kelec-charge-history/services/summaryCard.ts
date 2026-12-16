import { SUMMARY_COST_ITEMS, SUMMARY_ITEMS, SummaryCardLayout, SummaryItemId } from "../models/ChargesHistoryLayout";
import { GridBlock, GridRow, RowLimits, gridRows } from "./blockGrid";
import { visibleItems } from "./itemsLayout";

/** Lignes du bilan : trois petites tuiles, deux moyennes, un grand bloc (une ligne de chiffre, ou le graphique). */
export const SUMMARY_ROW_LIMITS: RowLimits = { small: 3, medium: 2, large: 1 };

/** Blocs du bilan proposés : sans le coût et le prix du kWh s'il n'y a ni tarif ni prix saisi. */
export const summaryShownItems = (hasCosts: boolean): SummaryItemId[] =>
    SUMMARY_ITEMS.filter(id => hasCosts || !SUMMARY_COST_ITEMS.includes(id));

/** Blocs affichés du bilan, dans l'ordre, à leur taille (parmi ceux proposés, `shown`). */
export function summaryBlocks(layout: SummaryCardLayout, shown: readonly SummaryItemId[]): GridBlock<SummaryItemId>[] {
    return visibleItems(layout, shown).map(id => ({ id, size: layout.sizes[id] }));
}

/**
 * Lignes du bilan, regroupées pour l'affichage : les grands chiffres qui se suivent forment un groupe (séparés par un trait,
 * comme les totaux d'origine) ; le graphique et les lignes de tuiles sont seuls.
 */
export type SummaryGroup =
    | { kind: 'lines'; ids: SummaryItemId[] }
    | { kind: 'row'; row: GridRow<SummaryItemId> };

export function summaryGroups(blocks: readonly GridBlock<SummaryItemId>[], limits: RowLimits): SummaryGroup[] {
    const groups: SummaryGroup[] = [];
    for (const row of gridRows(blocks, limits)) {
        const isLine = row.size === 'large' && row.ids[0] !== 'chart';
        const last = groups[groups.length - 1];
        if (isLine && last?.kind === 'lines') last.ids.push(row.ids[0]);
        else groups.push(isLine ? { kind: 'lines', ids: [row.ids[0]] } : { kind: 'row', row });
    }
    return groups;
}
