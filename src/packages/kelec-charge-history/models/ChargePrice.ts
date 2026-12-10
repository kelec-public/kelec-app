/**
 * D'où vient le prix d'une charge.
 * - `homeTariff` : calculé avec les tarifs de la maison (kelec-charge-cost) ;
 * - `manual` : montant payé, saisi à la main (charge sur une borne publique, au travail…).
 *
 * Les futurs profils de recharge (domicile, borne publique…) s'ajouteront ici comme d'autres sources :
 * l'écran de détail affiche déjà une liste de sources, pas un simple interrupteur.
 */
export type ChargePriceSource = 'homeTariff' | 'manual';

/** Saisie d'un prix à la main : montant total payé, ou prix au kWh (multiplié par l'énergie de la charge). */
export type ManualPriceUnit = 'total' | 'perKwh';
