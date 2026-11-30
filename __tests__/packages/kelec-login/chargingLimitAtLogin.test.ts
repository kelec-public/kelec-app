import AsyncStorage from "@react-native-async-storage/async-storage";
import { CarMaker } from "../../../src/lib/clients/accounts/account";
import RenaultAccount from "../../../src/lib/clients/accounts/renaultAccount";
import CarModel from "../../../src/lib/clients/cars/carModel";
import { CarChargingLimitRepository } from "../../../src/packages/kelec-garage";
import { ListedVehicle, chargingLimitSupport } from "../../../src/packages/kelec-login/models/listedVehicle";
import { prepareChargingLimit } from "../../../src/packages/kelec-login/services/chargingLimitAtLogin";

const mockGetSocLevels = jest.fn();
jest.mock('../../../src/lib/clients/carMakers/renaultClient', () =>
    jest.fn().mockImplementation(() => ({ getSocLevels: mockGetSocLevels })));

const account = new RenaultAccount('a@x.fr', 'password', 'kamereon');
const vehicle = (features?: { featureId: number; status: string }[], carMaker = CarMaker.RENAULT, withStatus = true): ListedVehicle => ({
    car: new CarModel('VIN1', 'model', '', carMaker),
    connectedStatus: withStatus ? { connected: true, applicableFeatures: features } : undefined,
});

beforeEach(async () => {
    await AsyncStorage.clear();
    mockGetSocLevels.mockReset();
});

describe('chargingLimitSupport', () => {
    test('featureId 3001 activé : supported', () => {
        expect(chargingLimitSupport(vehicle([{ featureId: 362, status: 'ACTIVATED' }, { featureId: 3001, status: 'ACTIVATED' }]))).toBe('supported');
    });

    test('3001 absent ou désactivé : unsupported', () => {
        expect(chargingLimitSupport(vehicle([{ featureId: 362, status: 'ACTIVATED' }]))).toBe('unsupported');
        expect(chargingLimitSupport(vehicle([{ featureId: 3001, status: 'DEACTIVATED' }]))).toBe('unsupported');
    });

    test('pas de connectedStatus ou pas de features : unknown', () => {
        expect(chargingLimitSupport(vehicle(undefined, CarMaker.DACIA, false))).toBe('unknown');
        expect(chargingLimitSupport(vehicle(undefined, CarMaker.ALPINE))).toBe('unknown');
    });

    test('autres constructeurs : undefined', () => {
        expect(chargingLimitSupport(vehicle(undefined, CarMaker.HYUNDAI, false))).toBeUndefined();
        expect(chargingLimitSupport(vehicle(undefined, CarMaker.DEMO, false))).toBeUndefined();
    });
});

describe('prepareChargingLimit', () => {
    test('3001 activé : appel, limite enregistrée', async () => {
        mockGetSocLevels.mockResolvedValue({ status: 'ok', socTarget: 90 });
        await prepareChargingLimit(account, vehicle([{ featureId: 3001, status: 'ACTIVATED' }]));
        expect(await CarChargingLimitRepository.get('VIN1')).toEqual({ socTarget: 90 });
    });

    test("connectedStatus absent : on fait l'appel quand même", async () => {
        mockGetSocLevels.mockResolvedValue({ status: 'ok', socTarget: 75 });
        await prepareChargingLimit(account, vehicle(undefined, CarMaker.RENAULT, false));
        expect(mockGetSocLevels).toHaveBeenCalledTimes(1);
        expect(await CarChargingLimitRepository.get('VIN1')).toEqual({ socTarget: 75 });
    });

    test('3001 absent : pas d\'appel, ancienne limite effacée', async () => {
        await CarChargingLimitRepository.save('VIN1', { socTarget: 70 });
        await prepareChargingLimit(account, vehicle([{ featureId: 362, status: 'ACTIVATED' }]));
        expect(mockGetSocLevels).not.toHaveBeenCalled();
        expect(await CarChargingLimitRepository.get('VIN1')).toBeNull();
    });

    test("API trop lente : on n'attend pas", async () => {
        jest.useFakeTimers();
        mockGetSocLevels.mockReturnValue(new Promise(() => { }));
        const done = prepareChargingLimit(account, vehicle([{ featureId: 3001, status: 'ACTIVATED' }]), 1000);
        await jest.advanceTimersByTimeAsync(1000);
        await expect(done).resolves.toBeUndefined();
        jest.useRealTimers();
    });
});
