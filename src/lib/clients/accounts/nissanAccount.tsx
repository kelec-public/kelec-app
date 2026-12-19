import NissanClient, { NissanChargeLimitResult } from "../carMakers/nissan/nissanClient";
import { ChargePauseResumeAction, HvacStopAction } from "../carMakers/renaultEnums";
import CarModel from "../cars/carModel";
import Account, { CarFetchStatus, CarMaker } from "./account";

class NissanAccount extends Account {
    constructor(email: string, password: string, car?: CarModel) {
        super(email, password, CarMaker.NISSAN, car);
    }

    private client(): NissanClient {
        return new NissanClient(this.getEmail(), this.getPassword());
    }

    fetchCarStatus = (vin: string): Promise<CarFetchStatus> => this.client().getBatteryStatus(vin);

    fetchCarCockpit = (vin: string): Promise<CarFetchStatus> => this.client().getCockpit(vin);

    fetchLocationStatus = (vin: string): Promise<CarFetchStatus> => this.client().getLocation(vin);

    fetchHVACStatus = (vin: string): Promise<CarFetchStatus> => this.client().getHVACStatus(vin);

    fetchChargesHistory = (vin: string): Promise<CarFetchStatus> => this.client().getChargesHistory(vin);

    fetchChargeLimit = (vin: string): Promise<NissanChargeLimitResult> => this.client().getChargeLimit(vin);

    launchHVAC = (temperature: number): Promise<boolean> =>
        this.client().launchHVAC(this.getCar()?.getVin() ?? "", temperature);

    stopHVAC = (vin: string, action: HvacStopAction): Promise<boolean> => this.client().stopHVAC(vin, action);

    pauseResumeCharge = (vin: string, action: ChargePauseResumeAction): Promise<boolean> =>
        this.client().pauseResumeCharge(vin, action);
}

export default NissanAccount;
