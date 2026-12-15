/**
 * D'où vient le prix d'une charge, une fois son profil de recharge choisi (domicile, extérieur…, voir kelec-charge-cost).
 * - `tariff` : calculé avec les tarifs du profil ;
 * - `manual` : montant payé, saisi à la main (seule source d'un profil au prix variable).
 */
export type ChargePriceSource = 'tariff' | 'manual';

/** Saisie d'un prix à la main : montant total payé, ou prix au kWh (multiplié par l'énergie de la charge). */
export type ManualPriceUnit = 'total' | 'perKwh';
