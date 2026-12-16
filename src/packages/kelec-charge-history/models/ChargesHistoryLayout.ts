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
 * Éléments de la carte d'une charge, à droite de l'anneau de niveau.
 * Les stats qui se suivent forment une ligne (ou une grille avec une grande police), le coût et le kilométrage qui se suivent aussi.
 */
export type ChargeItemId =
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
    charge: ItemsLayout<ChargeItemId> & {
        /** Anneau de niveau à gauche de la carte. */
        showRing: boolean;
    };
};

export const SUMMARY_ITEMS: readonly SummaryItemId[] = ['chart', 'count', 'time', 'energy'];
export const MONTH_STATS: readonly MonthStatId[] = ['energy', 'time', 'cost'];
export const CHARGE_ITEMS: readonly ChargeItemId[] = [
    'period', 'levels', 'length', 'energy', 'levelDelta', 'power', 'v2gCharged', 'v2gDischarged', 'v2gBalance', 'cost', 'mileage',
];

/** Stats de la carte d'une charge : icône au-dessus de la valeur, sur une ligne séparée par des traits. */
export const CHARGE_STAT_ITEMS: readonly ChargeItemId[] = ['length', 'energy', 'levelDelta', 'power', 'v2gCharged', 'v2gDischarged', 'v2gBalance'];
/** Infos de la carte d'une charge : icône à côté de la valeur. */
export const CHARGE_INFO_ITEMS: readonly ChargeItemId[] = ['cost', 'mileage'];
/** Éléments propres aux sessions V2G : proposés dans les réglages seulement si l'historique en a. */
export const CHARGE_V2G_ITEMS: readonly ChargeItemId[] = ['v2gCharged', 'v2gDischarged', 'v2gBalance'];

export const defaultChargesHistoryLayout = (): ChargesHistoryLayout => ({
    showSummary: true,
    groupByMonth: true,
    summary: { order: [...SUMMARY_ITEMS], hidden: [] },
    monthHeader: { order: [...MONTH_STATS], hidden: [], showCount: true },
    monthContent: { showDays: true, showToggle: true },
    charge: { order: [...CHARGE_ITEMS], hidden: [], showRing: true },
});
