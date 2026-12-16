import AsyncStorage from "@react-native-async-storage/async-storage";
import Account, { CarMaker } from "../../../src/lib/clients/accounts/account";
import UserAccount from "../../../src/lib/clients/accounts/userAccount";
import CarModel from "../../../src/lib/clients/cars/carModel";
import { RenaultCredentials } from "../../../src/lib/clients/carMakers/renaultCredentials";
import * as sharedPlatformsData from "../../../src/lib/storage/sharedPlatformsData";
import { AccountRepository, CarImageRepository, ConnectedStatusRepository, GarageService, toImageUri, useCarImage } from "../../../src/packages/kelec-garage";
import { act, renderHook, waitFor } from "@testing-library/react-native";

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

test('toImageUri reconnaît une image PNG (photo ronde) ou JPEG', () => {
    expect(toImageUri('iVBORw0KGgoAAA')).toBe('data:image/png;base64,iVBORw0KGgoAAA');
    expect(toImageUri('/9j/4AAQ')).toBe('data:image/jpeg;base64,/9j/4AAQ');
});

describe("CarImageRepository : photo de l'utilisateur", () => {
    let saveNativeImage: jest.SpyInstance;
    beforeEach(() => {
        saveNativeImage = jest.spyOn(sharedPlatformsData, 'saveNativeImage').mockResolvedValue();
    });

    test("remplace l'image affichée (et celle des widgets), puis revient à l'originale", async () => {
        await CarImageRepository.save('VIN1', 'constructeur');
        expect(await CarImageRepository.hasCustom('VIN1')).toBe(false);

        await CarImageRepository.saveCustom('VIN1', 'photo1');
        await CarImageRepository.saveCustom('VIN1', 'photo2');
        expect(await CarImageRepository.hasCustom('VIN1')).toBe(true);
        expect(await CarImageRepository.get('VIN1')).toBe('photo2');
        expect(saveNativeImage).toHaveBeenLastCalledWith('photo2', 'VIN1');
        // la deuxième photo n'écrase pas l'image d'origine mise de côté
        expect(await AsyncStorage.getItem('VIN1/originalImage')).toBe('constructeur');

        await CarImageRepository.restoreOriginal('VIN1');
        expect(await CarImageRepository.get('VIN1')).toBe('constructeur');
        expect(saveNativeImage).toHaveBeenLastCalledWith('constructeur', 'VIN1');
        expect(await CarImageRepository.hasCustom('VIN1')).toBe(false);
        expect(await AsyncStorage.getItem('VIN1/originalImage')).toBeNull();
    });

    test("une voiture réajoutée garde la photo de l'utilisateur", async () => {
        await CarImageRepository.save('VIN1', 'ancienne');
        await CarImageRepository.saveCustom('VIN1', 'photo');

        await CarImageRepository.save('VIN1', 'nouvelle');
        expect(await CarImageRepository.get('VIN1')).toBe('photo');

        await CarImageRepository.restoreOriginal('VIN1');
        expect(await CarImageRepository.get('VIN1')).toBe('nouvelle');
    });

    test("une voiture sans image d'origine revient à « pas d'image »", async () => {
        await CarImageRepository.saveCustom('VIN1', 'photo');
        await CarImageRepository.restoreOriginal('VIN1');

        expect(await CarImageRepository.get('VIN1')).toBeNull();
        expect(await CarImageRepository.hasCustom('VIN1')).toBe(false);
    });

    test('restoreOriginal ne fait rien sans photo de l\'utilisateur', async () => {
        await CarImageRepository.save('VIN1', 'constructeur');
        saveNativeImage.mockClear();

        await CarImageRepository.restoreOriginal('VIN1');
        expect(saveNativeImage).not.toHaveBeenCalled();
        expect(await CarImageRepository.get('VIN1')).toBe('constructeur');
    });

    test("garde la photo d'origine et son cadrage pour reprendre le recadrage", async () => {
        const source = { photo: 'grandePhoto', width: 4000, height: 3000, crop: { zoom: 2, x: 0.1, y: -0.05, shape: 'round' as const } };
        await CarImageRepository.save('VIN1', 'constructeur');
        expect(await CarImageRepository.getCustomSource('VIN1')).toBeNull();

        await CarImageRepository.saveCustom('VIN1', 'recadrée', source);
        expect(await CarImageRepository.get('VIN1')).toBe('recadrée');
        expect(await CarImageRepository.getCustomSource('VIN1')).toEqual(source);
        // la photo d'origine n'est pas dans AsyncStorage (trop grande), seulement ses dimensions et le cadrage
        expect(await AsyncStorage.getItem('VIN1/customImageSource')).not.toContain('grandePhoto');

        // une photo sans source (ancienne version) efface la source précédente
        await CarImageRepository.saveCustom('VIN1', 'autre');
        expect(await CarImageRepository.getCustomSource('VIN1')).toBeNull();

        await CarImageRepository.saveCustom('VIN1', 'recadrée', source);
        await CarImageRepository.restoreOriginal('VIN1');
        expect(await CarImageRepository.getCustomSource('VIN1')).toBeNull();
        expect(await AsyncStorage.getItem('VIN1/customImageSource')).toBeNull();
    });

    test('useCarImage suit la nouvelle image', async () => {
        await CarImageRepository.save('VIN7', 'constructeur');
        const { result } = renderHook(() => useCarImage('VIN7'));
        await waitFor(() => expect(result.current).toBe('constructeur'));

        await act(() => CarImageRepository.saveCustom('VIN7', 'photo'));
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
