import Account, { CarMaker } from "../../../../lib/clients/accounts/account";
import NissanAccount from "../../../../lib/clients/accounts/nissanAccount";
import NissanClient, { isSupportedNissan, NissanVehicle } from "../../../../lib/clients/carMakers/nissan/nissanClient";
import CarModel from "../../../../lib/clients/cars/carModel";
import { ListedVehicle } from "../../models/listedVehicle";
import { LoginResult } from "../../models/loginResult";
import { LoginSource } from "../../types/loginSource";
import { loginErrorMessageKey } from "../loginErrors";
import { PLACEHOLDER_CAR_IMAGE } from "./renaultLoginSource";

const firstFilled = (...values: (string | undefined)[]): string | undefined =>
    values.find(value => typeof value === 'string' && value.trim() !== '');

export const nissanVehicleName = (vehicle: NissanVehicle): string =>
    firstFilled(vehicle.nickname, vehicle.vehicleNickName, vehicle.displayedModelName, vehicle.modelName) ?? vehicle.vin;

export class NissanLoginSource implements LoginSource {
    async authenticate(email: string, password: string): Promise<LoginResult> {
        const trimmedEmail = email.trim().toLowerCase();
        const response = await new NissanClient(trimmedEmail, password).login();
        return response.canLogin
            ? { status: 'ok', account: new NissanAccount(trimmedEmail, password) }
            : { status: 'error', messageKey: loginErrorMessageKey(response.errorMessage) };
    }

    async listVehicles(account: Account): Promise<ListedVehicle[]> {
        const response = await new NissanClient(account.getEmail(), account.getPassword()).getVehicles();
        if (response.hasError) throw new Error('Unable to fetch Nissan vehicles');

        return response.vehicles
            .filter(isSupportedNissan)
            .map(vehicle => ({
                car: new CarModel(
                    vehicle.vin,
                    nissanVehicleName(vehicle),
                    firstFilled(vehicle.pictureURL) ?? PLACEHOLDER_CAR_IMAGE,
                    CarMaker.NISSAN,
                    firstFilled(vehicle.registrationNumber),
                ),
            }));
    }
}
