import {
    BlockSize, CARD_TEXT_SCALES, CHARGE_BLOCKS, CHARGE_BLOCK_SIZES, ChargeCardLayout, ChargesHistoryLayout, MONTH_STATS, SUMMARY_BLOCK_SIZES, SUMMARY_ITEMS,
    SUMMARY_NEW_ITEMS, defaultChargesHistoryLayout,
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
        // les blocs ajoutés depuis sont masqués : un bilan déjà personnalisé ne change pas
        summary: {
            ...normalizeItems(root.summary, SUMMARY_ITEMS, SUMMARY_NEW_ITEMS),
            sizes: validSizes(asObject(asObject(root.summary).sizes), SUMMARY_ITEMS, SUMMARY_BLOCK_SIZES, defaults.summary.sizes),
        },
        monthHeader: {
            ...normalizeItems(monthHeader, MONTH_STATS),
            showCount: asBoolean(monthHeader.showCount, defaults.monthHeader.showCount),
        },
        monthContent: {
            showDays: asBoolean(monthContent.showDays, defaults.monthContent.showDays),
            showToggle: asBoolean(monthContent.showToggle, defaults.monthContent.showToggle),
        },
        charge: normalizeChargeCard(charge, defaults.charge),
        textScale: CARD_TEXT_SCALES.includes(root.textScale as number) ? root.textScale as number : defaults.textScale,
    };
}

/** Taille des textes des cartes un cran plus grande (`+1`) ou plus petite (`-1`) ; `null` au bout des tailles proposées. */
export function stepTextScale(scale: number, step: 1 | -1): number | null {
    const index = CARD_TEXT_SCALES.indexOf(scale);
    return CARD_TEXT_SCALES[(index < 0 ? CARD_TEXT_SCALES.indexOf(1) : index) + step] ?? null;
}

/** Carte d'une charge lue du stockage : tailles permises seulement (sinon celle par défaut), style de jauge connu. */
function normalizeChargeCard(stored: Record<string, unknown>, defaults: ChargeCardLayout): ChargeCardLayout {
    return {
        ...normalizeItems(stored, CHARGE_BLOCKS),
        sizes: validSizes(asObject(stored.sizes), CHARGE_BLOCKS, CHARGE_BLOCK_SIZES, defaults.sizes),
        gauge: stored.gauge === 'bar' || stored.gauge === 'ring' ? stored.gauge : defaults.gauge,
    };
}

/** Tailles lues du stockage : seulement celles permises pour chaque bloc (sinon celle par défaut). */
function validSizes<T extends string>(
    stored: Record<string, unknown>,
    ids: readonly T[],
    allowed: Record<T, readonly BlockSize[]>,
    defaults: Record<T, BlockSize>,
): Record<T, BlockSize> {
    const sizes = { ...defaults };
    ids.forEach(id => {
        const size = stored[id];
        if (allowed[id].includes(size as BlockSize)) sizes[id] = size as BlockSize;
    });
    return sizes;
}
