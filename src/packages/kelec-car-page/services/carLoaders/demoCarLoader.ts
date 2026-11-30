import { DEMO_SOC_TARGET, demoCarData } from "../../../../lib/clients/accounts/demoCars";
import { CarDataLoader, LoadContext, RemoteResult } from "../../types/carLoader";
import { CarLoaderDeps } from "../../types/carLoaderDeps";
import { syncCarChargingLimit } from "../../../kelec-garage";

export class DemoCarLoader implements CarDataLoader {
    constructor(private readonly deps: CarLoaderDeps) { }

    /** Données datées de maintenant : la démo est toujours « à jour » (heure de fin de charge, prochaine charge). */
    async loadFromCache({ handler }: LoadContext): Promise<void> {
        const data = demoCarData(this.deps.carModel.getVin());
        const now = new Date().toISOString();

        handler.setApiData({ hasError: false, apiData: { ...data.battery, timestamp: now } });
        handler.setCockpitStatus?.({ hasError: false, apiData: data.cockpit });
        handler.setCarChargingLimit?.(DEMO_SOC_TARGET);
        if (data.chargesSettings) {
            handler.setChargingSettings?.({ hasError: false, apiData: { ...data.chargesSettings, dateTime: now } });
        }
    }

    /** Pas de réseau : on enregistre seulement la limite de charge, lue par l'écran du modèle de la voiture. */
    async loadFromNetwork(): Promise<RemoteResult> {
        await syncCarChargingLimit(this.deps.account, this.deps.carModel.getVin());
        return { status: 'ok' };
    }
}
