import HvacStatus from "../../models/HvacStatus";
import { CommandOnlyHvacSource } from "./commandOnlyHvacSource";

/** SOC minimum (%) des voitures démo pour lancer la climatisation. */
export const DEMO_MINIMUM_HVAC_SOC = 10;

/** En démo, le décompte local détermine si la climatisation tourne. */
export class DemoHvacSource extends CommandOnlyHvacSource {
    readonly canStop = true;

    async loadCachedStatus(): Promise<HvacStatus | null> {
        return new HvacStatus(false, DEMO_MINIMUM_HVAC_SOC);
    }

    syncStatus(): Promise<HvacStatus | null> {
        return this.loadCachedStatus();
    }

    async stop(): Promise<boolean> {
        return true;
    }
}
