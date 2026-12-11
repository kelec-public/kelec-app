/** Nom de la route de l'écran d'historique, à enregistrer dans le navigateur de la page voiture. */
export const CHARGES_HISTORY_ROUTE = 'ChargesView' as const;

/** Écran de détail d'une charge (et de son prix). La charge est retrouvée par son début (sérialisable). */
export const CHARGE_DETAIL_ROUTE = 'ChargeDetail' as const;

export type ChargeDetailRouteParams = {
    chargeStartDate: string;
};
