import { buildUserAccount } from "../../src/packages/kelec-garage";
import * as sharedPlatformsData from '../../src/lib/storage/sharedPlatformsData';
import AsyncStorage from "@react-native-async-storage/async-storage";
import CarModel from "../../src/lib/clients/cars/carModel";
import Account, { CarMaker } from "../../src/lib/clients/accounts/account";
import UserAccount from "../../src/lib/clients/accounts/userAccount";
import { render, waitFor, screen, userEvent } from "@testing-library/react-native";
import { Alert, AlertButton } from "react-native";
import { launchImageLibrary } from "react-native-image-picker";
import { hasTab, selectTab } from '../../testUtils/tabs';
import App from "../../App";


jest.useFakeTimers();

const mockSaveNativeAccount = jest.fn();
jest.spyOn(sharedPlatformsData, 'saveNativeAccount').mockImplementation(mockSaveNativeAccount);

beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    const car1: CarModel = new CarModel('vin1', 'model1', 'url.com', CarMaker.RENAULT, 'AA001AA');
    await AsyncStorage.setItem('vin1/image', 'image1');
    const account1: Account = new Account('email', 'password', CarMaker.RENAULT, car1);
    const userAccount: UserAccount = new UserAccount([account1]);
    await AsyncStorage.setItem('account', JSON.stringify(userAccount));
    await AsyncStorage.setItem('kelecNextGen', "true");
});


jest.mock('../../src/lib/clients/carMakers/renaultClient', () => {
    return jest.fn().mockImplementation(() => {
        return {
            getVehicles: jest.fn().mockResolvedValue({
                vehicles: []
            }),
            getSocLevels: jest.fn().mockResolvedValue({ status: 'unavailable' }),
            getBatteryStatus: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getCockpit: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getLocation: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getChargesHistory: jest.fn().mockResolvedValue({
                hasError: true
            })
        }
    });
});

const mockLaunchImageLibrary = launchImageLibrary as jest.Mock;

const openProfile = async () => {
    render(<App />);
    await waitFor(() => {
        expect(hasTab('account')).toBe(true);
    });
    await selectTab('account');
    await waitFor(() => {
        expect(screen.getByTestId('profileView')).toBeDefined();
    });
};

const displayedImage = () => screen.getByTestId('profileFeaturedCar').findAllByType(require('react-native').Image)[0].props.source.uri;

test("remplace l'image de la voiture par une photo de l'utilisateur, puis revient à l'originale", async () => {
    const alert = jest.spyOn(Alert, 'alert');
    const userSetup = userEvent.setup();
    await openProfile();
    await waitFor(() => expect(displayedImage()).toBe('data:image/jpeg;base64,image1'));

    // pas encore de photo : la galerie s'ouvre directement
    mockLaunchImageLibrary.mockResolvedValueOnce({ assets: [{ base64: 'photo' }] });
    await userSetup.press(screen.getByTestId('changeCarImageButton'));

    await waitFor(() => expect(displayedImage()).toBe('data:image/jpeg;base64,photo'));
    expect(mockLaunchImageLibrary).toHaveBeenCalledWith(expect.objectContaining({ mediaType: 'photo', includeBase64: true }));
    expect(await AsyncStorage.getItem('vin1/image')).toBe('photo');
    expect(alert).not.toHaveBeenCalled();

    // avec une photo : choix entre [annuler, image d'origine, autre photo]
    await userSetup.press(screen.getByTestId('changeCarImageButton'));
    await waitFor(() => expect(alert).toHaveBeenCalledTimes(1));
    const buttons = alert.mock.calls[0][2] as AlertButton[];
    expect(buttons.map(button => button.text)).toEqual([expect.any(String), 'restoreCarImage', 'chooseCarPhoto']);
    expect(buttons[0].style).toBe('cancel');

    await buttons[1].onPress?.();
    await waitFor(() => expect(displayedImage()).toBe('data:image/jpeg;base64,image1'));
    expect(await AsyncStorage.getItem('vin1/image')).toBe('image1');
    expect(await AsyncStorage.getItem('vin1/originalImage')).toBeNull();
});

test("annuler la galerie ne change pas l'image", async () => {
    const userSetup = userEvent.setup();
    await openProfile();

    await userSetup.press(screen.getByTestId('changeCarImageButton'));

    await waitFor(() => expect(mockLaunchImageLibrary).toHaveBeenCalled());
    expect(await AsyncStorage.getItem('vin1/image')).toBe('image1');
    expect(await AsyncStorage.getItem('vin1/originalImage')).toBeNull();
});
