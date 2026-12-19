import NissanAccount from "../../../../lib/clients/accounts/nissanAccount";
import { syncCarChargingLimit, CarChargingLimitRepository } from "../../../kelec-garage";
import { CarDataLoader, LoadContext, RemoteResult } from "../../types/carLoader";
import { CarLoaderDeps } from "../../types/carLoaderDeps";

const COCKPIT_KEY = 'cockpitStatus';

export class NissanCarLoader implements CarDataLoader {
    constructor(private readonly deps: CarLoaderDeps<NissanAccount>) { }

    private get vin(): string {
        return this.deps.carModel.getVin();
    }

    async loadFromCache({ handler }: LoadContext): Promise<void> {
        const { storageHandler } = this.deps;
        const [battery, cockpit, chargingLimit] = await Promise.all([
            storageHandler.getStoredApiData(this.vin),
            storageHandler.getStoredApiData(this.vin, COCKPIT_KEY),
            CarChargingLimitRepository.get(this.vin),
        ]);

        if (battery) handler.setApiData(battery);
        if (cockpit) handler.setCockpitStatus?.(cockpit);
        handler.setCarChargingLimit?.(chargingLimit?.socTarget ?? null);
    }

    async loadFromNetwork({ handler, notify }: LoadContext): Promise<RemoteResult> {
        const { account, storageHandler } = this.deps;

        const battery = await account.fetchCarStatus(this.vin);
        if (battery.hasError) {
            return { status: 'error', message: battery.errorMessage ?? '' };
        }
        handler.setApiData(battery);
        await storageHandler.storeApiData(battery, this.vin);
        notify();

        await Promise.all([
            account.fetchCarCockpit(this.vin).then(async cockpit => {
                if (cockpit.hasError) return;
                handler.setCockpitStatus?.(cockpit);
                await storageHandler.storeApiData(cockpit, this.vin, COCKPIT_KEY);
            }),
            syncCarChargingLimit(account, this.vin).then(limit => handler.setCarChargingLimit?.(limit?.socTarget ?? null)),
        ]);
        notify();
        return { status: 'ok' };
    }
}
