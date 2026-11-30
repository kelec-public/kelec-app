import AsyncStorage from "@react-native-async-storage/async-storage";
import { CarMaker } from "../../../src/lib/clients/accounts/account";
import DemoAccount from "../../../src/lib/clients/accounts/demoAccount";
import HyundaiAccount from "../../../src/lib/clients/accounts/hyundaiAccount";
import RenaultAccount from "../../../src/lib/clients/accounts/renaultAccount";
import { CarChargingLimitRepository, syncCarChargingLimit } from "../../../src/packages/kelec-garage";

const mockGetSocLevels = jest.fn();
jest.mock('../../../src/lib/clients/carMakers/renaultClient', () =>
    jest.fn().mockImplementation(() => ({ getSocLevels: mockGetSocLevels })));

const renault = (carMaker = CarMaker.RENAULT) => new RenaultAccount('a@x.fr', 'password', 'kamereon', undefined, undefined, undefined, carMaker);

beforeEach(async () => {
    await AsyncStorage.clear();
    mockGetSocLevels.mockReset();
});

test.each([CarMaker.RENAULT, CarMaker.DACIA, CarMaker.ALPINE])('%s : la limite reçue est enregistrée', async carMaker => {
    mockGetSocLevels.mockResolvedValue({ status: 'ok', socTarget: 80, lastEnergyUpdateTimestamp: '2025-04-18T06:51:09Z' });

    expect(await syncCarChargingLimit(renault(carMaker), 'VIN1')).toEqual({ socTarget: 80, lastEnergyUpdateTimestamp: '2025-04-18T06:51:09Z' });
    expect(mockGetSocLevels).toHaveBeenCalledWith('VIN1');
    expect(await CarChargingLimitRepository.get('VIN1')).toEqual({ socTarget: 80, lastEnergyUpdateTimestamp: '2025-04-18T06:51:09Z' });
});

test('échec temporaire : la dernière limite connue est gardée', async () => {
    await CarChargingLimitRepository.save('VIN1', { socTarget: 70 });
    mockGetSocLevels.mockResolvedValue({ status: 'unavailable' });

    expect(await syncCarChargingLimit(renault(), 'VIN1')).toEqual({ socTarget: 70 });
    expect(await CarChargingLimitRepository.get('VIN1')).toEqual({ socTarget: 70 });
});

test('exception du client : comme un échec temporaire', async () => {
    await CarChargingLimitRepository.save('VIN1', { socTarget: 70 });
    mockGetSocLevels.mockRejectedValue(new Error('boom'));

    expect(await syncCarChargingLimit(renault(), 'VIN1')).toEqual({ socTarget: 70 });
});

test('voiture non compatible : la limite enregistrée est effacée', async () => {
    await CarChargingLimitRepository.save('VIN1', { socTarget: 70 });
    mockGetSocLevels.mockResolvedValue({ status: 'unsupported' });

    expect(await syncCarChargingLimit(renault(), 'VIN1')).toBeNull();
    expect(await CarChargingLimitRepository.get('VIN1')).toBeNull();
});

test('démo : 80 %, sans appel', async () => {
    expect(await syncCarChargingLimit(new DemoAccount('demo', 'demo', CarMaker.DEMO), 'VF1AA')).toEqual({ socTarget: 80 });
    expect(await CarChargingLimitRepository.get('VF1AA')).toEqual({ socTarget: 80 });
    expect(mockGetSocLevels).not.toHaveBeenCalled();
});

test('Hyundai : rien', async () => {
    expect(await syncCarChargingLimit(new HyundaiAccount('a@x.fr', 'password', '1234'), 'VIN1')).toBeNull();
    expect(await CarChargingLimitRepository.get('VIN1')).toBeNull();
    expect(mockGetSocLevels).not.toHaveBeenCalled();
});
