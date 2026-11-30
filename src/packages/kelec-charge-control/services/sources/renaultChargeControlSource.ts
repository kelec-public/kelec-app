import Account from "../../../../lib/clients/accounts/account";
import { ChargePauseResumeAction } from "../../models/chargeControlAction";
import { ChargeControlSource } from "../../types/chargeControlSource";

/** Renault / Dacia / Alpine : endpoint `kcm` `charge/pause-resume`. */
export class RenaultChargeControlSource implements ChargeControlSource {
    constructor(private readonly account: Account, private readonly vin: string) { }

    send(action: ChargePauseResumeAction): Promise<boolean> {
        return this.account.pauseResumeCharge(this.vin, action);
    }
}
