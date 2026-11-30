import { DemoChargePause } from "../../../../lib/clients/accounts/demoCars";
import { ChargePauseResumeAction } from "../../models/chargeControlAction";
import { ChargeControlSource } from "../../types/chargeControlSource";

/** Démo : rien n'est envoyé, la pause est simulée en mémoire et lue par le car loader démo (visible au prochain rafraîchissement). */
export class DemoChargeControlSource implements ChargeControlSource {
    constructor(private readonly vin: string) { }

    async send(action: ChargePauseResumeAction): Promise<boolean> {
        DemoChargePause.setPaused(this.vin, action === ChargePauseResumeAction.PAUSE);
        return true;
    }
}
