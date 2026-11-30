import { ChargePauseResumeAction } from "../models/chargeControlAction";

/** Pause / reprise de la charge pour une voiture. */
export interface ChargeControlSource {
    /** true si la voiture a accepté la commande. */
    send(action: ChargePauseResumeAction): Promise<boolean>;
}
