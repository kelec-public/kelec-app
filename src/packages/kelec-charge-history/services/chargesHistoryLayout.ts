import {
    CHARGE_INFO_ITEMS, CHARGE_ITEMS, CHARGE_STAT_ITEMS, ChargeItemId, ChargesHistoryLayout, MONTH_STATS, SUMMARY_ITEMS,
    defaultChargesHistoryLayout,
} from "../models/ChargesHistoryLayout";
import { normalizeItems } from "./itemsLayout";

const asObject = (value: unknown): Record<string, unknown> =>
    typeof value === 'object' && value !== null ? value as Record<string, unknown> : {};

const asBoolean = (value: unknown, fallback: boolean): boolean => typeof value === 'boolean' ? value : fallback;

/** Personnalisation lue du stockage, rendue valide : chaque valeur absente ou invalide reprend sa valeur par défaut. */
export function normalizeChargesHistoryLayout(stored: unknown): ChargesHistoryLayout {
    const defaults = defaultChargesHistoryLayout();
    const root = asObject(stored);
    const monthHeader = asObject(root.monthHeader);
    const monthContent = asObject(root.monthContent);
    const charge = asObject(root.charge);
    return {
        showSummary: asBoolean(root.showSummary, defaults.showSummary),
        groupByMonth: asBoolean(root.groupByMonth, defaults.groupByMonth),
        summary: normalizeItems(root.summary, SUMMARY_ITEMS),
        monthHeader: {
            ...normalizeItems(monthHeader, MONTH_STATS),
            showCount: asBoolean(monthHeader.showCount, defaults.monthHeader.showCount),
        },
        monthContent: {
            showDays: asBoolean(monthContent.showDays, defaults.monthContent.showDays),
            showToggle: asBoolean(monthContent.showToggle, defaults.monthContent.showToggle),
        },
        charge: {
            ...normalizeItems(charge, CHARGE_ITEMS),
            showRing: asBoolean(charge.showRing, defaults.charge.showRing),
        },
    };
}

/** Une ligne de la carte d'une charge : la période, les niveaux, ou une suite de stats ou d'infos. */
export type ChargeCardRow =
    | { kind: 'period' }
    | { kind: 'levels' }
    | { kind: 'stats'; items: ChargeItemId[] }
    | { kind: 'info'; items: ChargeItemId[] };

/** Lignes de la carte d'une charge, d'après ses éléments affichés (dans l'ordre) : les stats et les infos qui se suivent sont regroupées. */
export function chargeCardRows(items: readonly ChargeItemId[]): ChargeCardRow[] {
    const rows: ChargeCardRow[] = [];
    for (const id of items) {
        const kind = CHARGE_STAT_ITEMS.includes(id) ? 'stats' : CHARGE_INFO_ITEMS.includes(id) ? 'info' : id as 'period' | 'levels';
        const last = rows[rows.length - 1];
        if ((kind === 'stats' || kind === 'info') && last?.kind === kind) {
            last.items.push(id);
        } else if (kind === 'stats' || kind === 'info') {
            rows.push({ kind, items: [id] });
        } else {
            rows.push({ kind });
        }
    }
    return rows;
}
