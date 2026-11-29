import { NEUTRAL_200, NEUTRAL_300, NEUTRAL_400 } from "../../kelec-model/lib/colours";

/** Bordure fine des cartes et boutons secondaires de la page compte. */
export const borderColour = (isDarkMode: boolean): string => isDarkMode ? NEUTRAL_400 : NEUTRAL_200;

/** Texte secondaire (plaque ou VIN). */
export const SECONDARY_TEXT_COLOUR = NEUTRAL_300;
