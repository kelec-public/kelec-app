import { createContext, useContext } from "react";
import { ChargesHistoryLayout, defaultChargesHistoryLayout } from "../models/ChargesHistoryLayout";

/** Personnalisation appliquée aux cartes de l'historique (mois, charges). Par défaut : l'affichage d'origine. */
const ChargesLayoutContext = createContext<ChargesHistoryLayout>(defaultChargesHistoryLayout());

export const useChargesLayout = () => useContext(ChargesLayoutContext);

export default ChargesLayoutContext;
