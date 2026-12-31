import { VinStorage } from '../../../../packages/kelec-storage/vinStorage';
import { CarFetchStatus } from '../../accounts/account';
import CarMakerClient, { CarMakerClientErrors } from '../carMakerClient';
import { ChargePauseResumeAction, HvacStopAction } from '../renaultEnums';
import { NISSAN_BFF_URL, NissanSession } from './nissanSession';

const CAR_ADAPTER_URL = 'https://alliance-platform-caradapter-prod.apps.eu2.kamereon.io/car-adapter';
const USER_ADAPTER_URL = 'https://alliance-platform-usersadapter-prod.apps.eu2.kamereon.io/user-adapter';

const CAN_GENERATION_KEY = 'nissanCanGeneration';
const SERVICES_KEY = 'nissanServices';

/** Service IDs of the vehicle list (`services[].id`), as the NissanConnect Services app and the Kamereon API name them. */
export enum NissanService {
    CHARGING_START = 299,
    CHARGING_STOP = 303,
}

const activatedServices = (vehicle: NissanVehicle): number[] => (vehicle.services ?? [])
    .filter(service => service?.activationState === 'ACTIVATED' || service?.state === 'ACTIVATED')
    .map(service => Number(service.id))
    .filter(id => Number.isInteger(id));

/**
 * true if the vehicle accepts both stopping and starting a charge. Some vehicles, such as a 2025 Micra, list the start
 * service only. false while the services are unknown.
 */
export async function nissanSupportsChargeControl(vin: string): Promise<boolean> {
    const services = await VinStorage.getJSON<number[]>(vin, SERVICES_KEY).catch(() => null);
    return Array.isArray(services)
        && services.includes(NissanService.CHARGING_START)
        && services.includes(NissanService.CHARGING_STOP);
}

/**
 * Model code of the Micra EV, the only Nissan checked against a real car.
 * Other models stay out of the app until their endpoints are confirmed.
 */
const MICRA_EV_MODEL_CODE = 'HTB';

export const isSupportedNissan = (vehicle: NissanVehicle): boolean => vehicle.modelCode === MICRA_EV_MODEL_CODE;

/** Vehicle of `GET bff-web/v1/users/{userId}/vehicle` (main fields only). */
export type NissanVehicle = {
    vin: string;
    modelName?: string;
    displayedModelName?: string;
    nickname?: string;
    vehicleNickName?: string;
    modelCode?: string;
    pictureURL?: string;
    registrationNumber?: string;
    canGeneration?: string;
    iceEvFlag?: string;
    services?: { id?: number | string; state?: string; activationState?: string }[];
};

export type NissanVehiclesResponse = {
    hasError: boolean;
    errorMessage?: string;
    vehicles: NissanVehicle[];
};

/** Attributes of `GET bff-web/v3/cars/{vin}/battery-status`. */
export type NissanBatteryStatus = {
    lastUpdateTime?: string;
    batteryLevel?: number;
    batteryAutonomy?: number;
    rangeHvacOff?: number;
    rangeHvacOn?: number;
    batteryAvailableEnergy?: number;
    plugStatus?: number;
    chargingStatus?: number;
    chargingRemainingTime?: number;
    instantaneousPower?: number;
};

export type NissanCockpitStatus = {
    totalMileage?: number;
};

/** Target read from `GET bff-web/v1/cars/{vin}/minimum-charge-limit`, with the same outcomes as Renault's `soc-levels`. */
export type NissanChargeLimitResult =
    | { status: 'ok'; socTarget: number }
    | { status: 'unsupported' }
    | { status: 'unavailable' };

type Request = {
    method?: 'GET' | 'POST';
    body?: object;
};

type ApiResponse = {
    status: number;
    /** null when the body isn't JSON. */
    json: any;
};

const TEMPORARY_FAILURE_STATUSES = new Set([401, 408, 429]);

const attributesOf = (json: any): any => json?.data?.attributes ?? json?.data ?? json;

class NissanClient extends CarMakerClient {

    private async send(url: string, accessToken: string, { method = 'GET', body }: Request): Promise<ApiResponse> {
        const response = await fetch(url, {
            method,
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/vnd.api+json',
                // The live `bff-web` answers 406 to `application/json` on the charge history, and to `application/vnd.api+json` on the battery status.
                Accept: '*/*',
                ...(url.startsWith(NISSAN_BFF_URL) ? { isNewKMREnvironment: 'TRUE' } : {}),
            },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        let json: any = null;
        try {
            json = await response.json();
        } catch {
            json = null;
        }
        return { status: response.status, json };
    }

    /** Authenticated request. A rejected token is renewed once. Throws on a network failure. */
    private async request(url: string, options: Request = {}): Promise<ApiResponse | { status: 0; json: null; error: CarMakerClientErrors }> {
        const token = await NissanSession.getAccessToken(this.getEmail(), this.getPassword());
        if (token.status === 'error') return { status: 0, json: null, error: token.error };

        const response = await this.send(url, token.accessToken, options);
        if (response.status !== 401) return response;

        const renewed = await NissanSession.getAccessToken(this.getEmail(), this.getPassword(), true);
        if (renewed.status === 'error') return { status: 0, json: null, error: renewed.error };
        return this.send(url, renewed.accessToken, options);
    }

    private async getStatus(url: string): Promise<CarFetchStatus> {
        try {
            const response = await this.request(url);
            if ('error' in response) return { hasError: true, errorMessage: response.error };

            const attributes = attributesOf(response.json);
            if (response.status !== 200 || attributes === null || typeof attributes !== 'object') {
                return { hasError: true, errorMessage: CarMakerClientErrors.SERVER_ERROR };
            }
            return { hasError: false, apiData: attributes };
        } catch {
            return { hasError: true, errorMessage: CarMakerClientErrors.SERVER_ERROR };
        }
    }

    /** true if the API accepted the action: its response then carries the action ID. */
    private async sendAction(vin: string, action: string, type: string, attributes?: object): Promise<boolean> {
        try {
            const response = await this.request(`${CAR_ADAPTER_URL}/v1/cars/${vin}/actions/${action}`, {
                method: 'POST',
                body: { data: { type, ...(attributes === undefined ? {} : { attributes }) } },
            });
            return !('error' in response) && response.status >= 200 && response.status < 300 && response.json?.data?.id !== undefined;
        } catch {
            return false;
        }
    }

    /** Checks the credentials with a new sign-in: a stored session would accept any password for a known email address. */
    login = async (): Promise<{ canLogin: boolean; errorMessage?: CarMakerClientErrors }> => {
        await NissanSession.clear(this.getEmail());
        const token = await NissanSession.getAccessToken(this.getEmail(), this.getPassword());
        return token.status === 'ok' ? { canLogin: true } : { canLogin: false, errorMessage: token.error };
    }

    getVehicles = async (): Promise<NissanVehiclesResponse> => {
        try {
            const user = await this.request(`${USER_ADAPTER_URL}/v1/users/current`);
            if ('error' in user) return { hasError: true, errorMessage: user.error, vehicles: [] };
            const userId = user.json?.userId ?? user.json?.data?.attributes?.userId ?? user.json?.data?.id;
            if (typeof userId !== 'string' || userId === '') return { hasError: true, vehicles: [] };

            // The app reads the first list. Open-source clients tested on real accounts read the second one, which has the same fields.
            let list = await this.request(`${NISSAN_BFF_URL}/v1/users/${encodeURIComponent(userId)}/vehicle`);
            if ('error' in list || list.status !== 200 || !Array.isArray(list.json?.data)) {
                list = await this.request(`${NISSAN_BFF_URL}/v5/users/${encodeURIComponent(userId)}/cars`);
            }
            if ('error' in list || list.status !== 200 || !Array.isArray(list.json?.data)) return { hasError: true, vehicles: [] };

            const vehicles: NissanVehicle[] = list.json.data.filter((vehicle: NissanVehicle) => typeof vehicle?.vin === 'string');
            await Promise.all(vehicles.flatMap(vehicle => [
                ...(typeof vehicle.canGeneration === 'string' ? [VinStorage.setString(vehicle.vin, CAN_GENERATION_KEY, vehicle.canGeneration)] : []),
                ...(Array.isArray(vehicle.services) ? [VinStorage.setJSON(vehicle.vin, SERVICES_KEY, activatedServices(vehicle))] : []),
            ]));
            return { hasError: false, vehicles };
        } catch {
            return { hasError: true, vehicles: [] };
        }
    }

    /** `canGeneration` of the vehicle, which the battery status call requires. Read from the vehicle list when it isn't stored yet. */
    private async canGeneration(vin: string): Promise<string | null> {
        const stored = await VinStorage.getString(vin, CAN_GENERATION_KEY);
        if (stored !== null) return stored;

        const { vehicles } = await this.getVehicles();
        return vehicles.find(vehicle => vehicle.vin === vin)?.canGeneration ?? null;
    }

    getBatteryStatus = async (vin: string): Promise<CarFetchStatus> => {
        const canGeneration = await this.canGeneration(vin).catch(() => null);
        const query = canGeneration === null ? '' : `?canGen=${encodeURIComponent(canGeneration)}`;
        const status = await this.getStatus(`${NISSAN_BFF_URL}/v3/cars/${vin}/battery-status${query}`);
        if (!status.hasError && typeof status.apiData?.batteryLevel !== 'number') {
            return { hasError: true, errorMessage: CarMakerClientErrors.SERVER_ERROR };
        }
        return status;
    }

    getCockpit = (vin: string): Promise<CarFetchStatus> =>
        this.getStatus(`${CAR_ADAPTER_URL}/v2/cars/${vin}/cockpit`);

    getLocation = async (vin: string): Promise<CarFetchStatus> => {
        const url = `${CAR_ADAPTER_URL}/v1/cars/${vin}/location`;
        try {
            const response = await this.request(url);
            // The server answers 404 until the car has sent a position: ask the car for one, as the app does, for the next reading.
            if (!('error' in response) && response.status === 404) {
                await this.sendAction(vin, 'refresh-location', 'RefreshLocation');
                return { hasError: true, errorMessage: CarMakerClientErrors.SERVER_ERROR };
            }
        } catch {
            return { hasError: true, errorMessage: CarMakerClientErrors.SERVER_ERROR };
        }
        return this.getStatus(url);
    }

    getHVACStatus = (vin: string): Promise<CarFetchStatus> =>
        this.getStatus(`${CAR_ADAPTER_URL}/v1/cars/${vin}/hvac-status`);

    getChargesHistory = async (vin: string): Promise<CarFetchStatus> => {
        // The app reads the first URL. The second one is reported to work on a 2025 Micra.
        const urls = [
            `${NISSAN_BFF_URL}/v1/cars/${vin}/charges?start=20000101&end=20401231`,
            `${CAR_ADAPTER_URL}/v1/cars/${vin}/charges?start=2000-01-01&end=2040-12-31`,
        ];
        let hasNoHistory = false;
        let errorMessage = CarMakerClientErrors.SERVER_ERROR;
        try {
            for (const url of urls) {
                const response = await this.request(url);
                if ('error' in response) {
                    errorMessage = response.error;
                    continue;
                }
                const charges = attributesOf(response.json)?.charges;
                if (response.status === 200 && Array.isArray(charges)) return { hasError: false, apiData: charges };
                // A car that has never charged answers 404 "No charge history for this vin".
                hasNoHistory = hasNoHistory || response.status === 404;
            }
        } catch {
            return { hasError: true, errorMessage: CarMakerClientErrors.SERVER_ERROR };
        }
        return hasNoHistory ? { hasError: false, apiData: [] } : { hasError: true, errorMessage };
    }

    /** Never rejects: an exception counts as a temporary failure. */
    getChargeLimit = async (vin: string): Promise<NissanChargeLimitResult> => {
        try {
            const response = await this.request(`${NISSAN_BFF_URL}/v1/cars/${vin}/minimum-charge-limit`);
            if ('error' in response || response.status >= 500 || TEMPORARY_FAILURE_STATUSES.has(response.status)) {
                return { status: 'unavailable' };
            }
            const target = attributesOf(response.json)?.stopChargingTarget;
            return response.status === 200 && Number.isInteger(target) && target >= 1 && target <= 100
                ? { status: 'ok', socTarget: target }
                : { status: 'unsupported' };
        } catch {
            return { status: 'unavailable' };
        }
    }

    launchHVAC = (vin: string, temperature: number): Promise<boolean> =>
        this.sendAction(vin, 'hvac-start', 'HvacStart', { action: 'start', targetTemperature: temperature });

    stopHVAC = (vin: string, action: HvacStopAction): Promise<boolean> =>
        this.sendAction(vin, 'hvac-start', 'HvacStart', { action });

    /** The Nissan API has no pause: stopping and starting the charge are the equivalent commands. */
    pauseResumeCharge = (vin: string, action: ChargePauseResumeAction): Promise<boolean> =>
        this.sendAction(vin, 'charging-start', 'ChargingStart', { action: action === ChargePauseResumeAction.PAUSE ? 'stop' : 'start' });

    /** Asks the car to send a new battery status to the servers. The new status arrives later. */
    refreshBatteryStatus = (vin: string): Promise<boolean> =>
        this.sendAction(vin, 'refresh-battery-status', 'RefreshBatteryStatus');
}

export default NissanClient;
