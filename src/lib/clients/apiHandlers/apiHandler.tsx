
import AppPreferences from "../../appPreferences/model/appPreferences";
import { CarFetchStatus } from "../accounts/account";
import { ChargeSettingsStatus } from "../carMakers/renaultClient";
import CarType from "../cars/carTypes/carType";

interface ApiHandler {
    getCarRange(appPreferences: AppPreferences): number;
    getCarMileage(appPreferences: AppPreferences): number;
    getBatteryLevel(): number;
    setApiData(carFetch: CarFetchStatus): void;
    getAvailableEnergy(carType: CarType): number;
    setCockpitStatus?(carFetch: CarFetchStatus): void;
    getLastUpdateDate(): Date;
    hasError(): boolean;
    getIsCarPlugged(): boolean;
    getIsCarCharging(): boolean;
    getRemainingMinutes(): number;
    getEndChargeHour(): Date;
    getChargeText(): string;
    getChargingPower(carType: CarType): number;
    getIsCarICE(): boolean;
    getICERange(appPreferences: AppPreferences): number;
    getICEFuelLevel(): number;
    getAllEnginesRange(appPreferences: AppPreferences): number;
    /** Limite de charge utilisée pour l'affichage et les calculs (barre, puissance estimée). */
    getChargingLimit(carType: CarType): number;
    /** true si la barre de limite de charge doit être affichée. */
    shouldDisplayChargingLimit(carType: CarType): boolean;
    /** Limite de charge lue dans la voiture (null si inconnue) : prioritaire sur celle saisie par l'utilisateur. */
    setCarChargingLimit?(socTarget: number | null): void;
    getIsV2GOrV2L(): boolean;

    // for charging settings
    setChargingSettings?(carFetch: CarFetchStatus): void;
    shouldDisplayNextChargeSettings(): boolean;
    getChargingSettings(): ChargeSettingsStatus | null;
}


export default ApiHandler;