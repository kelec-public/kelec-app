/**
 * Personnalisation de l'écran d'historique (`chargesHistoryLayout`, données de l'app, commune à toutes les voitures).
 * Chaque carte a une liste d'éléments : `order` les contient tous, masqués compris (un élément remis retrouve sa place),
 * `hidden` ceux que l'utilisateur a retirés. Par défaut, l'écran est celui d'avant la personnalisation.
 */

/** Éléments du bilan, sous son en-tête (donnée tracée et année). */
export type SummaryItemId = 'chart' | 'count' | 'time' | 'energy';

/** Totaux de l'en-tête d'un mois. */
export type MonthStatId = 'energy' | 'time' | 'cost';

/**
 * Blocs de la carte d'une charge. La jauge est l'anneau à gauche de la carte (style `ring`), ou une barre pleine largeur
 * placée parmi les autres blocs (style `bar`).
 */
export type ChargeBlockId =
    | 'gauge'
    | 'period'
    | 'levels'
    | 'length'
    | 'energy'
    | 'levelDelta'
    | 'power'
    | 'v2gCharged'
    | 'v2gDischarged'
    | 'v2gBalance'
    | 'cost'
    | 'mileage';

/**
 * Taille d'un bloc : petit (icône au-dessus de la valeur ; les petits blocs qui se suivent forment une ligne de stats),
 * moyen (icône à côté de la valeur ; deux par ligne), grand (grosse valeur, toute la largeur).
 */
export type ChargeBlockSize = 'small' | 'medium' | 'large';

export type ChargeGaugeStyle = 'ring' | 'bar';

export type ItemsLayout<T extends string> = {
    order: T[];
    hidden: T[];
};

export type ChargesHistoryLayout = {
    /** Carte du bilan en haut de l'historique. */
    showSummary: boolean;
    /** Charges regroupées dans une carte par mois (en-tête, vue du mois) ; sinon, toutes à la suite. */
    groupByMonth: boolean;
    summary: ItemsLayout<SummaryItemId>;
    monthHeader: ItemsLayout<MonthStatId> & {
        /** Nombre de charges sous le nom du mois. */
        showCount: boolean;
    };
    monthContent: {
        /** Calendrier ou barres par jour (lequel : préférence `chargesMonthView`) ; sinon, seulement les charges. */
        showDays: boolean;
        /** Choix « Vue calendrier » / « Vue liste » dans chaque mois. */
        showToggle: boolean;
    };
    charge: ChargeCardLayout;
};

/** Carte d'une charge : blocs (ordre, masqués), taille de chacun, style de la jauge. */
export type ChargeCardLayout = ItemsLayout<ChargeBlockId> & {
    sizes: Record<ChargeBlockId, ChargeBlockSize>;
    gauge: ChargeGaugeStyle;
};

export const SUMMARY_ITEMS: readonly SummaryItemId[] = ['chart', 'count', 'time', 'energy'];
export const MONTH_STATS: readonly MonthStatId[] = ['energy', 'time', 'cost'];
export const CHARGE_BLOCKS: readonly ChargeBlockId[] = [
    'gauge', 'period', 'levels', 'length', 'energy', 'levelDelta', 'power', 'v2gCharged', 'v2gDischarged', 'v2gBalance', 'cost', 'mileage',
];

/** Tailles qui ont du sens pour chaque bloc (la première est celle par défaut si la taille enregistrée n'est plus permise). */
export const CHARGE_BLOCK_SIZES: Record<ChargeBlockId, readonly ChargeBlockSize[]> = {
    gauge: ['large'],
    period: ['large'],
    levels: ['large', 'medium'],
    length: ['small', 'medium', 'large'],
    energy: ['small', 'medium', 'large'],
    levelDelta: ['small', 'medium', 'large'],
    power: ['small', 'medium', 'large'],
    v2gCharged: ['small', 'medium', 'large'],
    v2gDischarged: ['small', 'medium', 'large'],
    v2gBalance: ['small', 'medium', 'large'],
    cost: ['medium', 'small', 'large'],
    mileage: ['medium', 'small', 'large'],
};

/** Éléments propres aux sessions V2G : proposés dans les réglages seulement si l'historique en a. */
export const CHARGE_V2G_BLOCKS: readonly ChargeBlockId[] = ['v2gCharged', 'v2gDischarged', 'v2gBalance'];

/** Tailles par défaut : la carte d'avant la personnalisation. */
const DEFAULT_SIZES: Record<ChargeBlockId, ChargeBlockSize> = {
    gauge: 'large',
    period: 'large',
    levels: 'large',
    length: 'small',
    energy: 'small',
    levelDelta: 'small',
    power: 'small',
    v2gCharged: 'small',
    v2gDischarged: 'small',
    v2gBalance: 'small',
    cost: 'medium',
    mileage: 'medium',
};

export type ChargeCardPresetId = 'detailed' | 'compact' | 'minimal' | 'bar';

const preset = (
    visible: ChargeBlockId[],
    gauge: ChargeGaugeStyle,
    sizes: Partial<Record<ChargeBlockId, ChargeBlockSize>> = {},
): ChargeCardLayout => ({
    order: [...visible, ...CHARGE_BLOCKS.filter(id => !visible.includes(id))],
    hidden: CHARGE_BLOCKS.filter(id => !visible.includes(id)),
    sizes: { ...DEFAULT_SIZES, ...sizes },
    gauge,
});

/** Modèles de départ de la carte d'une charge. « Détaillé » est la carte par défaut. */
export const CHARGE_CARD_PRESETS: Record<ChargeCardPresetId, () => ChargeCardLayout> = {
    detailed: () => preset([...CHARGE_BLOCKS], 'ring'),
    // anneau, niveaux, et une ligne de stats
    compact: () => preset(['gauge', 'levels', 'length', 'energy', 'levelDelta', 'v2gBalance', 'cost'], 'ring', { cost: 'small' }),
    // sans jauge : la date, l'énergie et le prix
    minimal: () => preset(['period', 'energy', 'v2gBalance', 'cost'], 'ring', { energy: 'medium', v2gBalance: 'medium' }),
    // barre de niveau sous les niveaux, à la place de l'anneau
    bar: () => preset(
        ['period', 'levels', 'gauge', 'length', 'energy', 'levelDelta', 'power', 'v2gCharged', 'v2gDischarged', 'v2gBalance', 'cost', 'mileage'],
        'bar',
    ),
};

export const CHARGE_CARD_PRESET_IDS: readonly ChargeCardPresetId[] = ['detailed', 'compact', 'minimal', 'bar'];

export const defaultChargesHistoryLayout = (): ChargesHistoryLayout => ({
    showSummary: true,
    groupByMonth: true,
    summary: { order: [...SUMMARY_ITEMS], hidden: [] },
    monthHeader: { order: [...MONTH_STATS], hidden: [], showCount: true },
    monthContent: { showDays: true, showToggle: true },
    charge: CHARGE_CARD_PRESETS.detailed(),
});
