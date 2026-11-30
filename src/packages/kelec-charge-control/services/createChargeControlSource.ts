import Account, { CarMaker } from "../../../lib/clients/accounts/account";
import { DEMO_CHARGE_PAUSE_RESUME_VIN } from "../../../lib/clients/accounts/demoCars";
import { CarModelCodeRepository } from "../../kelec-garage";
import { PAUSE_RESUME_MODEL_CODES } from "../models/chargeControlAction";
import { ChargeControlSource } from "../types/chargeControlSource";
import { DemoChargeControlSource } from "./sources/demoChargeControlSource";
import { RenaultChargeControlSource } from "./sources/renaultChargeControlSource";

/**
 * Source de pause / reprise de la charge pour la voiture du compte, ou null si elle ne le permet pas :
 * - Renault / Dacia / Alpine : selon le code modèle enregistré (`PAUSE_RESUME_MODEL_CODES`) ;
 * - démo : seulement la voiture `DEMO_CHARGE_PAUSE_RESUME_VIN` ;
 * - Hyundai : jamais.
 */
export async function createChargeControlSource(account: Account): Promise<ChargeControlSource | null> {
    const car = account.getCar();
    if (car === undefined) return null;
    const vin = car.getVin();

    switch (car.getCarmaker()) {
        case CarMaker.DEMO:
            return vin === DEMO_CHARGE_PAUSE_RESUME_VIN ? new DemoChargeControlSource(vin) : null;
        case CarMaker.RENAULT:
        case CarMaker.DACIA:
        case CarMaker.ALPINE: {
            const modelCode = await CarModelCodeRepository.get(vin);
            return modelCode !== null && PAUSE_RESUME_MODEL_CODES.has(modelCode)
                ? new RenaultChargeControlSource(account, vin)
                : null;
        }
        default:
            return null;
    }
}
