/** Noms des routes des tarifs, à enregistrer dans le navigateur qui les ouvre (pages poussées, barre d'onglets masquée). */
export const TARIFF_LIST_ROUTE = 'TariffList' as const;
export const TARIFF_EDITOR_ROUTE = 'TariffEditor' as const;
export const CHARGE_PROFILE_EDITOR_ROUTE = 'ChargeProfileEditor' as const;

/** Les tarifs sont propres à chaque voiture. `profileId` : profil affiché à l'ouverture (absent : le profil par défaut). */
export type TariffListRouteParams = {
    vin: string;
    profileId?: string;
};

/** `tariffId` absent : nouveau tarif. `profileId` absent : profil par défaut. */
export type TariffEditorRouteParams = {
    vin: string;
    profileId?: string;
    tariffId?: string;
};

/** `profileId` absent : nouveau profil. */
export type ChargeProfileEditorRouteParams = {
    vin: string;
    profileId?: string;
};
