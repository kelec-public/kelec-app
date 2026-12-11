import { createContext } from "react";
import Charge from "../models/Charge";

/** Ouvre le détail d'une charge simple depuis une carte de l'historique ; `null` : pas de détail. */
const OpenChargeContext = createContext<((charge: Charge) => void) | null>(null);

export default OpenChargeContext;
