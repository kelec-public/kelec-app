import AsyncStorage from "@react-native-async-storage/async-storage";
import AppPreferences from "../../../src/lib/appPreferences/model/appPreferences";
import { CarMaker } from "../../../src/lib/clients/accounts/account";
import NissanAccount from "../../../src/lib/clients/accounts/nissanAccount";
import UserAccount from "../../../src/lib/clients/accounts/userAccount";
import NissanApiHandler from "../../../src/lib/clients/apiHandlers/nissanApiHandler";
import { CarMakerClientErrors } from "../../../src/lib/clients/carMakers/carMakerClient";
import { ChargePauseResumeAction } from "../../../src/lib/clients/carMakers/renaultEnums";
import CarModel from "../../../src/lib/clients/cars/carModel";
import CarType from "../../../src/lib/clients/cars/carTypes/carType";
import StorageHandler from "../../../src/lib/storage/storageHandler";
import { createCarLoader } from "../../../src/packages/kelec-car-page/services/createCarLoader";
import { NissanCarLoader } from "../../../src/packages/kelec-car-page/services/carLoaders/nissanCarLoader";
import { createChargeControlSource } from "../../../src/packages/kelec-charge-control/services/createChargeControlSource";
import { createChargesSource } from "../../../src/packages/kelec-charge-history/services/createChargesSource";
import { CarChargingLimitRepository, buildUserAccount, syncCarChargingLimit, withoutPasswords } from "../../../src/packages/kelec-garage";
import { createHvacSource } from "../../../src/packages/kelec-hvac/services/createHvacSource";
import { createLoginSource } from "../../../src/packages/kelec-login/services/createLoginSource";
import { NissanLoginSource, nissanVehicleName } from "../../../src/packages/kelec-login/services/sources/nissanLoginSource";
import { PLACEHOLDER_CAR_IMAGE } from "../../../src/packages/kelec-login/services/sources/renaultLoginSource";
import { createLocationSource } from "../../../src/packages/kelec-map/services/createLocationSource";

const mockClient = {
    login: jest.fn(),
    getVehicles: jest.fn(),
    getBatteryStatus: jest.fn(),
    getCockpit: jest.fn(),
    getLocation: jest.fn(),
    getHVACStatus: jest.fn(),
    getChargesHistory: jest.fn(),
    getChargeLimit: jest.fn(),
    launchHVAC: jest.fn(),
    stopHVAC: jest.fn(),
    pauseResumeCharge: jest.fn(),
};
jest.mock('../../../src/lib/clients/carMakers/nissan/nissanClient', () => ({
    ...jest.requireActual('../../../src/lib/clients/carMakers/nissan/nissanClient'),
    __esModule: true,
    default: jest.fn().mockImplementation(() => mockClient),
}));

const VIN = 'VNVFDD00000000001';
const car = () => new CarModel(VIN, 'Micra', PLACEHOLDER_CAR_IMAGE, CarMaker.NISSAN);
const account = () => new NissanAccount('me@example.com', 'password', car());
const carType = (size = 52, chargingLimit = 100) => new CarType({
    brand: { name: 'nissan', display_name: 'Nissan' },
    model: { name: 'micra_ev', display_name: 'Micra', engine_type: 'ELEC' },
    battery: { size, max_ac_power: 11, max_dc_power: 100 },
    chargingLimit,
});
const battery = (attributes: object) => ({ hasError: false, apiData: { lastUpdateTime: '2026-12-18T10:00:00Z', batteryLevel: 50, ...attributes } });

beforeEach(async () => {
    await AsyncStorage.clear();
    Object.values(mockClient).forEach(mock => mock.mockReset());
});

describe('NissanApiHandler', () => {
    const preferences = new AppPreferences();

    it('has an error until a battery status is set', () => {
        expect(new NissanApiHandler().hasError()).toBe(true);
        expect(new NissanApiHandler(battery({})).hasError()).toBe(false);
    });

    it('reads level, range, mileage, and update time', () => {
        const handler = new NissanApiHandler(battery({ batteryLevel: 64, batteryAutonomy: 210 }));
        handler.setCockpitStatus({ hasError: false, apiData: { totalMileage: 1234 } });

        expect(handler.getBatteryLevel()).toBe(64);
        expect(handler.getCarRange(preferences)).toBe(210);
        expect(handler.getCarMileage(preferences)).toBe(1234);
        expect(handler.getLastUpdateDate()).toEqual(new Date('2026-12-18T10:00:00Z'));
        expect(handler.getAvailableEnergy(carType())).toBe(33.28);
        expect(handler.getIsCarICE()).toBe(false);
    });

    it('falls back to the range without climate control', () => {
        expect(new NissanApiHandler(battery({ rangeHvacOff: 180, rangeHvacOn: 160 })).getCarRange(preferences)).toBe(180);
        expect(new NissanApiHandler(battery({})).getCarRange(preferences)).toBe(0);
    });

    it.each([
        [1, 1, true, true, 'charging'],
        [1, 0.3, true, false, 'scheduledCharge'],
        [0, 1, false, false, 'noCharging'],
        [1, 0.1, true, false, 'scheduledCharge'],
        [1, 0.2, true, false, 'endedCharge'],
        [1, 0, true, false, 'noCharging'],
        [0, 0.4, false, false, 'noCharging'],
        [-1, -1.1, false, false, 'noCharging'],
        [undefined, 0, false, false, 'noCharging'],
        [undefined, 1, true, true, 'charging'],
        [undefined, 0.2, true, false, 'endedCharge'],
        [undefined, -1, false, false, 'noCharging'],
    ])('plugStatus %p, chargingStatus %p', (plugStatus, chargingStatus, plugged, charging, text) => {
        const handler = new NissanApiHandler(battery({ plugStatus, chargingStatus }));
        expect(handler.getIsCarPlugged()).toBe(plugged);
        expect(handler.getIsCarCharging()).toBe(charging);
        expect(handler.getChargeText()).toBe(text);
    });

    it('estimates the charging power from the remaining time, up to the charge limit', () => {
        const handler = new NissanApiHandler(battery({ chargingRemainingTime: 120 }));
        expect(handler.getRemainingMinutes()).toBe(120);
        expect(handler.getEndChargeHour()).toEqual(new Date('2026-12-18T12:00:00Z'));
        expect(handler.getChargingPower(carType())).toBe(13);

        expect(handler.getChargingPower(carType(52, 80))).toBe(7.8);
        handler.setCarChargingLimit(90);
        expect(handler.getChargingPower(carType(52, 80))).toBe(10.4);
        expect(new NissanApiHandler(battery({})).getChargingPower(carType())).toBe(0);
    });

    it('uses the limit entered by the user, unless the car reports one', () => {
        const handler = new NissanApiHandler(battery({}));
        expect(handler.shouldDisplayChargingLimit(carType())).toBe(true);
        expect(handler.getChargingLimit(carType(52, 80))).toBe(80);

        handler.setCarChargingLimit(90);
        expect(handler.getChargingLimit(carType(52, 80))).toBe(90);
    });

    it('is the handler built for a Nissan car', () => {
        expect(new StorageHandler().buildApiHandler(CarMaker.NISSAN)).toBeInstanceOf(NissanApiHandler);
    });
});

describe('Nissan car loader', () => {
    const load = async (handler = new NissanApiHandler()) => {
        const loader = createCarLoader({ carModel: car(), account: account(), storageHandler: new StorageHandler() });
        const notify = jest.fn();
        const result = await loader.loadFromNetwork({ handler, notify });
        return { loader, handler, notify, result };
    };

    it('loads battery, then mileage and charge limit, and caches them', async () => {
        mockClient.getBatteryStatus.mockResolvedValue(battery({ batteryLevel: 64 }));
        mockClient.getCockpit.mockResolvedValue({ hasError: false, apiData: { totalMileage: 1234 } });
        mockClient.getChargeLimit.mockResolvedValue({ status: 'ok', socTarget: 80 });

        const { loader, handler, result } = await load();

        expect(loader).toBeInstanceOf(NissanCarLoader);
        expect(result).toEqual({ status: 'ok' });
        expect(handler.getBatteryLevel()).toBe(64);
        expect(handler.getCarMileage(new AppPreferences())).toBe(1234);
        expect(handler.getChargingLimit(carType())).toBe(80);

        const cached = new NissanApiHandler();
        await loader.loadFromCache({ handler: cached, notify: jest.fn() });
        expect(cached.getBatteryLevel()).toBe(64);
        expect(cached.getCarMileage(new AppPreferences())).toBe(1234);
        expect(cached.getChargingLimit(carType())).toBe(80);
    });

    it('stops at a battery error without calling the other endpoints', async () => {
        mockClient.getBatteryStatus.mockResolvedValue({ hasError: true, errorMessage: CarMakerClientErrors.INVALID_CREDENTIALS });

        const { result } = await load();

        expect(result).toEqual({ status: 'error', message: CarMakerClientErrors.INVALID_CREDENTIALS });
        expect(mockClient.getCockpit).not.toHaveBeenCalled();
        expect(mockClient.getChargeLimit).not.toHaveBeenCalled();
    });

    it('keeps the battery status when mileage and charge limit fail', async () => {
        mockClient.getBatteryStatus.mockResolvedValue(battery({}));
        mockClient.getCockpit.mockResolvedValue({ hasError: true });
        mockClient.getChargeLimit.mockResolvedValue({ status: 'unavailable' });

        const { handler, result } = await load();

        expect(result).toEqual({ status: 'ok' });
        expect(handler.hasError()).toBe(false);
        expect(handler.getChargingLimit(carType(52, 80))).toBe(80);
    });
});

describe('charge limit read from a Nissan', () => {
    it('saves the limit, clears it when unsupported, and keeps it on a temporary failure', async () => {
        mockClient.getChargeLimit.mockResolvedValueOnce({ status: 'ok', socTarget: 80 });
        expect(await syncCarChargingLimit(account(), VIN)).toEqual({ socTarget: 80 });

        mockClient.getChargeLimit.mockResolvedValueOnce({ status: 'unavailable' });
        expect((await syncCarChargingLimit(account(), VIN))?.socTarget).toBe(80);

        mockClient.getChargeLimit.mockResolvedValueOnce({ status: 'unsupported' });
        expect(await syncCarChargingLimit(account(), VIN)).toBeNull();
        expect(await CarChargingLimitRepository.get(VIN)).toBeNull();
    });
});

describe('Nissan login source', () => {
    it('is the source of the Nissan car maker', () => {
        expect(createLoginSource(CarMaker.NISSAN)).toBeInstanceOf(NissanLoginSource);
    });

    it('returns a Nissan account for valid credentials', async () => {
        mockClient.login.mockResolvedValue({ canLogin: true });

        const result = await new NissanLoginSource().authenticate(' Me@Example.com ', 'password');

        expect(result.status).toBe('ok');
        const loggedIn = (result as { account: NissanAccount }).account;
        expect(loggedIn).toBeInstanceOf(NissanAccount);
        expect(loggedIn.getEmail()).toBe('me@example.com');
        expect(loggedIn.getCarMaker()).toBe(CarMaker.NISSAN);
    });

    it('maps sign-in errors to messages', async () => {
        mockClient.login.mockResolvedValueOnce({ canLogin: false, errorMessage: CarMakerClientErrors.INVALID_CREDENTIALS });
        expect(await new NissanLoginSource().authenticate('a', 'b')).toEqual({ status: 'error', messageKey: 'invalidPassWord' });

        mockClient.login.mockResolvedValueOnce({ canLogin: false, errorMessage: CarMakerClientErrors.SERVER_ERROR });
        expect(await new NissanLoginSource().authenticate('a', 'b')).toEqual({ status: 'error', messageKey: 'serverError' });
    });

    it('lists only the Micra EV, with a name and an image', async () => {
        mockClient.getVehicles.mockResolvedValue({
            hasError: false,
            vehicles: [
                { vin: VIN, modelName: 'MICRA', nickname: ' ', pictureURL: 'https://example.com/micra.png', registrationNumber: 'AB12 CDE', iceEvFlag: 'EV', modelCode: 'HTB' },
                { vin: 'VIN2', nickname: 'Second Micra', modelCode: 'HTB' },
                { vin: 'VIN3', nickname: 'Family car', modelName: 'LEAF', iceEvFlag: 'EV', modelCode: 'ZE1' },
                { vin: 'VIN4', modelName: 'QASHQAI', iceEvFlag: 'ICE' },
                { vin: 'VIN5' },
            ],
        });

        const vehicles = await new NissanLoginSource().listVehicles(account());

        expect(vehicles.map(({ car: listed }) => [listed.getVin(), listed.getModel(), listed.getImageUrl(), listed.getCarmaker(), listed.getRegistrationNumber()])).toEqual([
            [VIN, 'MICRA', 'https://example.com/micra.png', CarMaker.NISSAN, 'AB12 CDE'],
            ['VIN2', 'Second Micra', PLACEHOLDER_CAR_IMAGE, CarMaker.NISSAN, undefined],
        ]);
        expect(nissanVehicleName({ vin: 'V', displayedModelName: 'Micra', modelName: 'MICRA' })).toBe('Micra');
    });

    it('throws when the list is unavailable', async () => {
        mockClient.getVehicles.mockResolvedValue({ hasError: true, vehicles: [] });
        await expect(new NissanLoginSource().listVehicles(account())).rejects.toThrow();
    });
});

describe('Nissan feature sources', () => {
    it('reads and commands climate control', async () => {
        const source = createHvacSource(car(), account());
        mockClient.getHVACStatus.mockResolvedValue({ hasError: false, apiData: { hvacStatus: 'on' } });
        mockClient.launchHVAC.mockResolvedValue(true);
        mockClient.stopHVAC.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

        expect((await source.syncStatus())?.isRunning).toBe(true);
        expect((await source.loadCachedStatus())?.isRunning).toBe(true);
        expect(await source.launch(21)).toBe(true);
        expect(mockClient.launchHVAC).toHaveBeenCalledWith(VIN, 21);
        expect(source.canStop).toBe(true);
        expect(await source.stop()).toBe(true);
        expect(mockClient.stopHVAC.mock.calls).toEqual([[VIN, 'stop'], [VIN, 'cancel']]);
    });

    it('reads the location', async () => {
        mockClient.getLocation.mockResolvedValue({ hasError: false, apiData: { gpsLatitude: 51.5, gpsLongitude: -0.1, lastUpdateTime: '2026-12-18T09:00:00Z' } });

        expect(await createLocationSource(car(), account())?.syncFromNetwork())
            .toEqual({ latitude: 51.5, longitude: -0.1, updatedAt: new Date('2026-12-18T09:00:00Z') });
    });

    it('reads the charge history', async () => {
        mockClient.getChargesHistory.mockResolvedValue({
            hasError: false,
            apiData: [{ chargeStartDate: '2026-12-01T10:00:00Z', chargeEndDate: '2026-12-01T11:00:00Z', chargeDuration: 60, chargeStartBatteryLevel: 20, chargeEndBatteryLevel: 40, chargeEnergyRecovered: 10.4 }],
        });

        const charges = await createChargesSource(car(), account())?.syncFromNetwork();

        expect(charges).toHaveLength(1);
        expect(charges?.[0].chargeEnergyRecovered).toBe(10.4);
    });

    it('stops and starts the charge', async () => {
        mockClient.pauseResumeCharge.mockResolvedValue(true);

        expect(await createChargeControlSource(account())).toBeNull();
        await AsyncStorage.setItem(`${VIN}/nissanServices`, '[299, 319]');
        expect(await createChargeControlSource(account())).toBeNull();
        await AsyncStorage.setItem(`${VIN}/nissanServices`, '[299, 303, 319]');

        const source = await createChargeControlSource(account());

        expect(await source?.send(ChargePauseResumeAction.PAUSE)).toBe(true);
        expect(mockClient.pauseResumeCharge).toHaveBeenCalledWith(VIN, ChargePauseResumeAction.PAUSE);
    });
});

describe('stored Nissan account', () => {
    it('is saved without extra fields and rebuilt as a Nissan account', async () => {
        const stored = JSON.parse(JSON.stringify(withoutPasswords(new UserAccount([account()]))));

        const { user } = await buildUserAccount(stored, async () => 'password');

        const rebuilt = user.getCars()[0];
        expect(rebuilt).toBeInstanceOf(NissanAccount);
        expect(rebuilt.getPassword()).toBe('password');
        expect(rebuilt.getCar()?.getVin()).toBe(VIN);
        expect(rebuilt.getCar()?.getCarmaker()).toBe(CarMaker.NISSAN);
    });
});
