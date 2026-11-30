import Account, { CarMaker } from "../../../lib/clients/accounts/account";
import { DEMO_SOC_TARGET } from "../../../lib/clients/accounts/demoCars";
import RenaultAccount from "../../../lib/clients/accounts/renaultAccount";
import { CarChargingLimit, CarChargingLimitRepository } from "./carChargingLimitRepository";

/**
 * Récupère la limite de charge réglée dans la voiture `vin` et l'enregistre.
 * Le VIN est passé à part : pendant l'ajout d'une voiture, elle n'est pas encore rattachée au compte.
 *
 * - Renault / Dacia / Alpine :
 *   - limite reçue : enregistrée et renvoyée ;
 *   - la voiture ne la gère pas (4xx, réponse sans limite valide) : la limite enregistrée est effacée, renvoie null ;
 *   - échec temporaire (réseau, 5xx…) : rien ne change, renvoie la dernière limite enregistrée.
 * - Démo : toujours `DEMO_SOC_TARGET`.
 * - Autres constructeurs : rien n'est fait, renvoie null.
 *
 * Ne rejette jamais.
 */
export async function syncCarChargingLimit(account: Account, vin: string): Promise<CarChargingLimit | null> {
    try {
        if (account.getCarMaker() === CarMaker.DEMO) {
            const limit = { socTarget: DEMO_SOC_TARGET };
            await CarChargingLimitRepository.save(vin, limit);
            return limit;
        }
        if (!(account instanceof RenaultAccount)) return null;

        const result = await account.fetchSocLevels(vin);
        switch (result.status) {
            case 'ok': {
                const limit = { socTarget: result.socTarget, lastEnergyUpdateTimestamp: result.lastEnergyUpdateTimestamp };
                await CarChargingLimitRepository.save(vin, limit);
                return limit;
            }
            case 'unsupported':
                await CarChargingLimitRepository.clear(vin);
                return null;
            case 'unavailable':
                return CarChargingLimitRepository.get(vin);
        }
    } catch {
        return CarChargingLimitRepository.get(vin);
    }
}
