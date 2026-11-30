import { ChargePauseResumeAction } from "../../../lib/clients/carMakers/renaultEnums";
import { RenaultModelCode } from "../../../lib/clients/carMakers/renault/kamereonIds";

export { ChargePauseResumeAction };

/** État de charge de la voiture, tel que l'affiche la carte batterie. */
export type ChargeState = {
    isPlugged: boolean;
    isCharging: boolean;
    isV2GOrV2L: boolean;
    batteryLevel: number;
};

/**
 * Commande proposée selon l'état de la voiture :
 * - en charge → mise en pause ;
 * - branchée sans charger, batterie pas pleine → reprise ;
 * - sinon (débranchée, V2G / V2L, batterie pleine) → rien.
 */
export function availableChargeAction(state: ChargeState): ChargePauseResumeAction | null {
    if (!state.isPlugged || state.isV2GOrV2L) return null;
    if (state.isCharging) return ChargePauseResumeAction.PAUSE;
    if (state.batteryLevel >= 100) return null;
    return ChargePauseResumeAction.RESUME;
}

/**
 * Codes modèle Kamereon qui acceptent `charge/pause-resume` (table de renault-api, `kamereon/models.py`).
 * La Spring MY25 le refuse (`err.func.wired.forbidden`) ; la Zoé phase 2 ne l'accepte que pour l'arrêt.
 */
export const PAUSE_RESUME_MODEL_CODES: ReadonlySet<string> = new Set([RenaultModelCode.DACIA_SPRING]);
