import AsyncStorage from "@react-native-async-storage/async-storage";
import Account, { CarMaker } from "../../../src/lib/clients/accounts/account";
import UserAccount from "../../../src/lib/clients/accounts/userAccount";
import CarModel from "../../../src/lib/clients/cars/carModel";
import { RenaultCredentials } from "../../../src/lib/clients/carMakers/renaultCredentials";
import * as sharedPlatformsData from "../../../src/lib/storage/sharedPlatformsData";
import { AccountRepository, CarImageRepository, ConnectedStatusRepository, GarageService, useCarImage } from "../../../src/packages/kelec-garage";
import { renderHook } from "@testing-library/react-native";

const car = (vin: string, email: string) =>
    new Account(email, 'password', CarMaker.RENAULT, new CarModel(vin, `model ${vin}`, '', CarMaker.RENAULT));

const vins = (user: UserAccount) => user.getCars().map(account => account.getCar()?.getVin());

let user: UserAccount;
let saveAccount: jest.SpyInstance;
let garage: GarageService;

beforeEach(async () => {
    await AsyncStorage.clear();
    user = new UserAccount([car('VIN1', 'a@x.fr'), car('VIN2', 'b@x.fr'), car('VIN3', 'c@x.fr')]);
    saveAccount = jest.spyOn(AccountRepository, 'save').mockResolvedValue();
    garage = new GarageService(user);
});

afterEach(() => {
    jest.restoreAllMocks();
});

const storageHandlerSaveCalled = () => saveAccount.mock.calls.length > 0;

describe('GarageService', () => {
    test('addCar ajoute une nouvelle voiture et enregistre', async () => {
        expect(await garage.addCar(car('VIN4', 'd@x.fr'))).toBe(true);
        expect(vins(user)).toEqual(['VIN1', 'VIN2', 'VIN3', 'VIN4']);
        expect(storageHandlerSaveCalled()).toBe(true);
    });

    test('addCar refuse un VIN déjà présent (un VIN est unique dans l\'app)', async () => {
        expect(garage.hasCar('VIN2')).toBe(true);
        expect(await garage.addCar(car('VIN2', 'autre@x.fr'))).toBe(false);
        expect(vins(user)).toEqual(['VIN1', 'VIN2', 'VIN3']);
        expect(storageHandlerSaveCalled()).toBe(false);
    });

    test('reorderCars range les voitures dans l\'ordre des VIN et enregistre', async () => {
        await garage.reorderCars(['VIN3', 'VIN1', 'VIN2']);
        expect(vins(user)).toEqual(['VIN3', 'VIN1', 'VIN2']);
        expect(saveAccount).toHaveBeenCalledWith(user);
    });

    test('reorderCars garde les voitures non listées à la fin, dans leur ordre', async () => {
        await garage.reorderCars(['VIN3', 'INCONNU']);
        expect(vins(user)).toEqual(['VIN3', 'VIN1', 'VIN2']);
    });

    test('renameCar renomme la voiture', async () => {
        await garage.renameCar('VIN3', 'Ma Zoé');
        expect(user.getCars()[2].getCar()?.getModel()).toBe('Ma Zoé');
    });

    test('deleteCar efface les identifiants du compte, retire la voiture et garde ses données', async () => {
        const clearCredentials = jest.spyOn(RenaultCredentials, 'clearCredentials').mockResolvedValue();
        await AsyncStorage.setItem('VIN1/image', 'image');

        await garage.deleteCar('VIN1');

        expect(clearCredentials).toHaveBeenCalledWith('a@x.fr');
        expect(vins(user)).toEqual(['VIN2', 'VIN3']);
        expect(saveAccount).toHaveBeenCalledWith(user);
        expect(await AsyncStorage.getItem('VIN1/image')).toBe('image'); // conservée pour une réimportation
    });

    test('deleteCar ne fait rien pour un VIN inconnu', async () => {
        const clearCredentials = jest.spyOn(RenaultCredentials, 'clearCredentials').mockResolvedValue();
        await garage.deleteCar('UNKNOWN');

        expect(clearCredentials).not.toHaveBeenCalled();
        expect(vins(user)).toEqual(['VIN1', 'VIN2', 'VIN3']);
    });
});

describe('CarImageRepository', () => {
    test('enregistre sous <vin>/image et transmet aux widgets', async () => {
        const saveNativeImage = jest.spyOn(sharedPlatformsData, 'saveNativeImage').mockResolvedValue();

        expect(await CarImageRepository.get('VIN1')).toBeNull();
        await CarImageRepository.save('VIN1', 'base64');

        expect(saveNativeImage).toHaveBeenCalledWith('base64', 'VIN1');
        expect(await AsyncStorage.getItem('VIN1/image')).toBe('base64');
        expect(await CarImageRepository.get('VIN1')).toBe('base64');
    });

    test('peek donne tout de suite la photo déjà lue ou enregistrée', async () => {
        jest.spyOn(sharedPlatformsData, 'saveNativeImage').mockResolvedValue();
        expect(CarImageRepository.peek('VIN9')).toBeNull();

        await AsyncStorage.setItem('VIN9/image', 'lue');
        await CarImageRepository.get('VIN9');
        expect(CarImageRepository.peek('VIN9')).toBe('lue');

        await CarImageRepository.save('VIN9', 'enregistrée');
        expect(CarImageRepository.peek('VIN9')).toBe('enregistrée');

        // le stockage fait foi : une photo effacée n'est plus en mémoire après la lecture suivante
        await AsyncStorage.removeItem('VIN9/image');
        expect(await CarImageRepository.get('VIN9')).toBeNull();
        expect(CarImageRepository.peek('VIN9')).toBeNull();
    });

    test('useCarImage affiche dès le premier rendu une photo déjà lue', async () => {
        await AsyncStorage.setItem('VIN8/image', 'photo');
        await CarImageRepository.get('VIN8');

        const { result } = renderHook(() => useCarImage('VIN8'));
        expect(result.current).toBe('photo');
    });
});

describe('ConnectedStatusRepository', () => {
    test('enregistre le connectedStatus tel quel sous <vin>/connectedStatus', async () => {
        const status = { connected: true, pbo: true, services: ['202'], applicableFeatures: [{ featureId: 4, status: 'ACTIVATED' }] };

        expect(await ConnectedStatusRepository.get('VIN1')).toBeNull();
        await ConnectedStatusRepository.save('VIN1', status, 1234);

        expect(JSON.parse((await AsyncStorage.getItem('VIN1/connectedStatus'))!)).toEqual(status);
        expect(await ConnectedStatusRepository.get('VIN1')).toEqual(status);
        expect(await AsyncStorage.getItem('VIN1/connectedStatusCheckedAt')).toBe('1234');
        expect(await ConnectedStatusRepository.lastCheckedAt('VIN1')).toBe(1234);
    });
});
