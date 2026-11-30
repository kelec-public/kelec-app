import { V2GApiSession } from "../carMakers/renault/v2gApiResponse";
import RenaultClient from "../carMakers/renaultClient";
import { RenaultSocLevelsResult } from "../carMakers/renault/socLevels";
import { ChargePauseResumeAction, HvacStopAction } from "../carMakers/renaultEnums";
import CarModel from "../cars/carModel";
import Account, { CarFetchStatus, CarMaker } from "./account";

class RenaultAccount extends Account {
    kamereonAccountID: string;
    firstName?: string;
    lastName?: string;
    constructor(email: string, password: string, kamereonAccountID: string, car?: CarModel, firstName?: string, lastName?: string, carMaker: CarMaker = CarMaker.RENAULT) {
        super(email, password, carMaker, car);
        this.kamereonAccountID = kamereonAccountID;
        this.firstName = firstName;
        this.lastName = lastName;
    }

    getKamereonAccountID(): string {
        return this.kamereonAccountID;
    }

    getFirstName(): string {
        return this.firstName ?? '';
    }

    getLastName(): string {
        return this.lastName ?? '';
    }

    fetchCarStatus = async (vin: string): Promise<CarFetchStatus> => {
        const client = new RenaultClient(this.getEmail(), this.getPassword(), this.getKamereonAccountID());
        const data = await client.getBatteryStatus(vin);
        return data;
    }

    fetchCarCockpit = async (vin: string): Promise<CarFetchStatus> => {
        const client = new RenaultClient(this.getEmail(), this.getPassword(), this.getKamereonAccountID());
        const data = await client.getCockpit(vin);
        return data;
    }

    fetchLocationStatus = async (vin: string): Promise<CarFetchStatus> => {
        const client = new RenaultClient(this.getEmail(), this.getPassword(), this.getKamereonAccountID());
        const data = await client.getLocation(vin);
        return data;
    }

    launchHVAC = async (temperature: number): Promise<boolean> => {
        const client = new RenaultClient(this.getEmail(), this.getPassword(), this.getKamereonAccountID());
        return await client.launchHVAC(this.getCar()?.getVin() ?? "", temperature);
    }

    stopHVAC = async (vin: string, action: HvacStopAction): Promise<boolean> => {
        const client = new RenaultClient(this.getEmail(), this.getPassword(), this.getKamereonAccountID());
        if (client.stopHVAC) {
            return await client.stopHVAC(vin, action);
        }
        return false;
    }

    fetchChargesHistory = async (vin: string): Promise<CarFetchStatus> => {
        const client = new RenaultClient(this.getEmail(), this.getPassword(), this.getKamereonAccountID());
        const data = await client.getChargesHistory(vin);
        return data;
    }

    fetchV2GSessions = async (vin: string): Promise<V2GApiSession[] | null> => {
        try {
            const client = new RenaultClient(this.getEmail(), this.getPassword(), this.getKamereonAccountID());
            const chargesHistory = await client.getV2GChargesHistory(vin);
            return chargesHistory;
        } catch {
            return null;
        }
    }

    fetchChargesSettings = async (vin: string): Promise<CarFetchStatus> => {
        const client = new RenaultClient(this.getEmail(), this.getPassword(), this.getKamereonAccountID());
        if (client.getChargeSettings) {
            return await client.getChargeSettings(vin);
        }
        return { hasError: true }
    }

    /** Limite de charge réglée dans la voiture. Ne rejette jamais : une exception compte comme un échec temporaire. */
    fetchSocLevels = async (vin: string): Promise<RenaultSocLevelsResult> => {
        try {
            const client = new RenaultClient(this.getEmail(), this.getPassword(), this.getKamereonAccountID());
            return await client.getSocLevels(vin);
        } catch {
            return { status: 'unavailable' };
        }
    }

    /** Ne rejette jamais : une exception compte comme un échec. */
    pauseResumeCharge = async (vin: string, action: ChargePauseResumeAction): Promise<boolean> => {
        try {
            const client = new RenaultClient(this.getEmail(), this.getPassword(), this.getKamereonAccountID());
            return await client.pauseResumeCharge(vin, action);
        } catch {
            return false;
        }
    }

    fetchHVACStatus = async (vin: string): Promise<CarFetchStatus> => {
        const client = new RenaultClient(this.getEmail(), this.getPassword(), this.getKamereonAccountID());
        if (client.getHVACStatus) {
            return await client.getHVACStatus(vin);
        }
        return { hasError: true }
    }
}

export default RenaultAccount;