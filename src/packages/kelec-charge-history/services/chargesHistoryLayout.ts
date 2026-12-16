import {
    CHARGE_BLOCKS, CHARGE_BLOCK_SIZES, ChargeBlockSize, ChargeCardLayout, ChargesHistoryLayout, MONTH_STATS, SUMMARY_ITEMS,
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
        charge: normalizeChargeCard(charge, defaults.charge),
    };
}

/** Carte d'une charge lue du stockage : tailles permises seulement (sinon celle par défaut), style de jauge connu. */
function normalizeChargeCard(stored: Record<string, unknown>, defaults: ChargeCardLayout): ChargeCardLayout {
    const sizes = asObject(stored.sizes);
    const validSizes = { ...defaults.sizes };
    CHARGE_BLOCKS.forEach(id => {
        const size = sizes[id];
        if (CHARGE_BLOCK_SIZES[id].includes(size as ChargeBlockSize)) validSizes[id] = size as ChargeBlockSize;
    });
    return {
        ...normalizeItems(stored, CHARGE_BLOCKS),
        sizes: validSizes,
        gauge: stored.gauge === 'bar' || stored.gauge === 'ring' ? stored.gauge : defaults.gauge,
    };
}
