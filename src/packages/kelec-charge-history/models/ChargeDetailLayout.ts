/**
 * Cartes du détail d'une charge, que l'on peut déplacer et masquer comme les widgets de l'écran d'accueil iOS.
 * Leur taille est fixe : `small` occupe une colonne de la grille, `large` toute la largeur (2 colonnes).
 */
export type DetailCardId =
    | 'levels'
    | 'duration'
    | 'energy'
    | 'power'
    | 'v2gCharged'
    | 'v2gDischarged'
    | 'v2gBalance'
    | 'mileage'
    | 'price';

export type DetailCardSize = 'small' | 'large';

export const DETAIL_CARD_SIZES: Record<DetailCardId, DetailCardSize> = {
    levels: 'large',
    duration: 'small',
    energy: 'small',
    power: 'small',
    v2gCharged: 'small',
    v2gDischarged: 'small',
    v2gBalance: 'small',
    mileage: 'small',
    price: 'large',
};

/** Ordre par défaut. Les cartes qu'une charge n'a pas (V2G, kilométrage inconnu…) sont simplement sautées. */
export const DEFAULT_DETAIL_ORDER: readonly DetailCardId[] = [
    'levels', 'duration', 'energy', 'power', 'v2gCharged', 'v2gDischarged', 'v2gBalance', 'mileage', 'price',
];

/**
 * Disposition du détail, la même pour toutes les charges (`chargeDetailLayout`, données de l'app).
 * `order` contient toutes les cartes, masquées comprises : une carte remise retrouve sa place.
 */
export type ChargeDetailLayout = {
    order: DetailCardId[];
    hidden: DetailCardId[];
};

export const DEFAULT_DETAIL_LAYOUT: ChargeDetailLayout = { order: [...DEFAULT_DETAIL_ORDER], hidden: [] };

export const isDetailCardId = (value: unknown): value is DetailCardId =>
    typeof value === 'string' && (DEFAULT_DETAIL_ORDER as readonly string[]).includes(value);
