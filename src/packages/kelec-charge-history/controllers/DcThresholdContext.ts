import { createContext } from "react";
import Charge from "../models/Charge";

/** Seuil DC (kW) de la voiture pour les vues de l'historique (voir `Charge.dcThresholdKw`). */
const DcThresholdContext = createContext<number>(Charge.DC_THRESHOLD_KW);

export default DcThresholdContext;
