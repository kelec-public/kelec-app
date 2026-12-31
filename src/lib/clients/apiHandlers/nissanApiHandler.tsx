import AppPreferences from "../../appPreferences/model/appPreferences";
import { getDistance } from "../../graphics/utils";
import { CarFetchStatus } from "../accounts/account";
import { NissanBatteryStatus, NissanCockpitStatus } from "../carMakers/nissan/nissanClient";
import CarType from "../cars/carTypes/carType";
import ApiHandler from "./apiHandler";

/**
 * `chargingStatus` values of the NissanConnect Services app (`BatteryStatus` constants).
 * The app only considers the car to be charging when it's plugged in with the status `CHARGING` (`isBatteryCharging`).
 */
export enum NissanChargingStatus {
    NOT_CHARGING = 0,
    WAITING = 0.1,
    ENDED = 0.2,
    IN_PROGRESS = 0.3,
    FLAP_OPENED = 0.4,
    CHARGING = 1,
}

const PLUGGED = 1;

class NissanApiHandler implements ApiHandler {
    private battery?: { hasError: boolean; apiData?: NissanBatteryStatus };
    private cockpit?: { hasError: boolean; apiData?: NissanCockpitStatus };
    private carChargingLimit: number | null = null;

    constructor(battery?: CarFetchStatus) {
        this.battery = battery;
    }

    setApiData(battery: CarFetchStatus): void {
        this.battery = battery;
    }

    setCockpitStatus(cockpit: CarFetchStatus): void {
        this.cockpit = cockpit;
    }

    hasError(): boolean {
        return this.battery?.hasError ?? true;
    }

    getBatteryLevel(): number {
        return this.battery?.apiData?.batteryLevel ?? 0;
    }

    getCarRange(appPreferences: AppPreferences): number {
        const data = this.battery?.apiData;
        const range = data?.batteryAutonomy ?? data?.rangeHvacOff ?? data?.rangeHvacOn ?? 0;
        return getDistance(range, appPreferences, true);
    }

    getCarMileage(appPreferences: AppPreferences): number {
        return getDistance(this.cockpit?.apiData?.totalMileage ?? 0, appPreferences);
    }

    getLastUpdateDate(): Date {
        return new Date(this.battery?.apiData?.lastUpdateTime ?? 0);
    }

    getAvailableEnergy(carType: CarType): number {
        return parseFloat((this.getBatteryLevel() * carType.getBatterySize() / 100).toFixed(2));
    }

    getIsCarPlugged(): boolean {
        const { plugStatus, chargingStatus } = this.battery?.apiData ?? {};
        // A Micra's battery status has no `plugStatus`: every charging status above 0 means that a cable is connected.
        if (typeof plugStatus !== 'number') return typeof chargingStatus === 'number' && chargingStatus > 0;
        return plugStatus === PLUGGED;
    }

    getIsCarCharging(): boolean {
        return this.getIsCarPlugged() && this.battery?.apiData?.chargingStatus === NissanChargingStatus.CHARGING;
    }

    getRemainingMinutes(): number {
        return this.battery?.apiData?.chargingRemainingTime ?? 0;
    }

    getEndChargeHour(): Date {
        const end = this.getLastUpdateDate();
        end.setMinutes(end.getMinutes() + this.getRemainingMinutes());
        return end;
    }

    getChargeText(): string {
        switch (this.battery?.apiData?.chargingStatus) {
            case NissanChargingStatus.WAITING:
            case NissanChargingStatus.IN_PROGRESS:
                return "scheduledCharge";
            case NissanChargingStatus.ENDED:
                return "endedCharge";
            case NissanChargingStatus.CHARGING:
                return this.getIsCarPlugged() ? "charging" : "noCharging";
            default:
                return "noCharging";
        }
    }

    /** The API gives no usable power figure: estimated from the energy left to charge and the remaining time. */
    getChargingPower(carType: CarType): number {
        const remainingMinutes = this.getRemainingMinutes();
        if (remainingMinutes <= 0) return 0;

        const targetEnergy = carType.getBatterySize() * this.getChargingLimit(carType) / 100;
        const toCharge = Math.max(targetEnergy - this.getAvailableEnergy(carType), 0);
        return parseFloat((60 * toCharge / remainingMinutes).toFixed(2));
    }

    getIsCarICE(): boolean {
        return false;
    }

    getICERange(): number {
        return 0;
    }

    getICEFuelLevel(): number {
        return 0;
    }

    getAllEnginesRange(appPreferences: AppPreferences): number {
        return this.getCarRange(appPreferences);
    }

    setCarChargingLimit(socTarget: number | null): void {
        this.carChargingLimit = socTarget;
    }

    getChargingLimit(carType: CarType): number {
        return this.carChargingLimit ?? carType.getChargingLimit();
    }

    shouldDisplayChargingLimit(carType: CarType): boolean {
        return this.carChargingLimit !== null || carType.shouldDisplayChargingLimit();
    }

    getIsV2GOrV2L(): boolean {
        return false;
    }

    shouldDisplayNextChargeSettings(): boolean {
        return false;
    }

    getChargingSettings(): null {
        return null;
    }
}

export default NissanApiHandler;
