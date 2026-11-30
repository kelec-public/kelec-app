import { V2GApiSession } from "../carMakers/renault/v2gApiResponse";
import { BatteryStatus, ChargeSettingsStatus, CockpitStatus, MapLocationStatus } from "../carMakers/renaultClient";

const mockData = require('../../../assets/car_data/mockDemoData.json');

/** Données d'une voiture de démo, au format de l'API Renault. */
export type DemoCarData = {
    battery: BatteryStatus;
    cockpit: CockpitStatus;
    map: MapLocationStatus;
    chargesSettings?: ChargeSettingsStatus;
    charges: any[];
    v2gSessions?: V2GApiSession[];
};

/** Voitures de démo : charge classique, V2G et hybride rechargeable. Mêmes VIN et valeurs côté natif : `DemoCar` (iOS et Android). */
export const DEMO_VINS = {
    classic: 'VF1AA',
    v2g: 'VF1AA2',
    hybrid: 'VF1AA3',
};

/** Données de la voiture de démo `vin` ; celles de la voiture classique si le VIN est inconnu. */
export const demoCarData = (vin: string): DemoCarData =>
    mockData.cars[vin] ?? mockData.cars[DEMO_VINS.classic];

/** Limite de charge réglée dans les voitures de démo (comme si l'API `soc-levels` répondait). Côté RN seulement : le natif ne lit pas cette limite. */
export const DEMO_SOC_TARGET = 80;

/** Voiture de démo qui accepte la pause / reprise de la charge (plaque AA-001-AA). */
export const DEMO_CHARGE_PAUSE_RESUME_VIN = DEMO_VINS.classic;

/**
 * Charge mise en pause depuis l'app, par VIN de démo. Simulation en mémoire, côté RN seulement :
 * perdue au redémarrage de l'app (la voiture recharge), ignorée par les widgets et la montre.
 */
const pausedDemoCharges = new Set<string>();

export const DemoChargePause = {
    isPaused: (vin: string): boolean => pausedDemoCharges.has(vin),
    setPaused: (vin: string, paused: boolean): void => {
        if (paused) pausedDemoCharges.add(vin);
        else pausedDemoCharges.delete(vin);
    },
    /** Pour les tests. */
    reset: (): void => pausedDemoCharges.clear(),
};
