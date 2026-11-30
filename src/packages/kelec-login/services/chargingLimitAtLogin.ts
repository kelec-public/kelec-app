import Account from "../../../lib/clients/accounts/account";
import { CarChargingLimitRepository, syncCarChargingLimit } from "../../kelec-garage";
import { ListedVehicle, chargingLimitSupport } from "../models/listedVehicle";

/** Au-delà, on passe à l'étape suivante sans attendre : le slider reste libre (limite récupérée au chargement de la page voiture). */
export const CHARGING_LIMIT_AT_LOGIN_TIMEOUT_MS = 8000;

/**
 * Avant le choix du modèle : enregistre la limite de charge réglée dans la voiture choisie,
 * pour que l'écran du modèle affiche un slider bloqué (limite connue) ou libre.
 *
 * - La liste des véhicules dit que la voiture ne la gère pas (`featureId` 3001 absent) : pas d'appel, limite effacée.
 * - Sinon (3001 activé, ou inconnu) : appel à l'API (démo : limite fixe ; Hyundai : rien).
 *
 * Ne rejette jamais.
 */
export async function prepareChargingLimit(account: Account, vehicle: ListedVehicle, timeoutMs = CHARGING_LIMIT_AT_LOGIN_TIMEOUT_MS): Promise<void> {
    const vin = vehicle.car.getVin();
    try {
        if (chargingLimitSupport(vehicle) === 'unsupported') {
            await CarChargingLimitRepository.clear(vin);
            return;
        }
        let timer: ReturnType<typeof setTimeout> | undefined;
        const timeout = new Promise<void>(resolve => { timer = setTimeout(resolve, timeoutMs); });
        await Promise.race([syncCarChargingLimit(account, vin), timeout]);
        clearTimeout(timer);
    } catch {
        // rien : le slider restera libre si le modèle gère la limite
    }
}
