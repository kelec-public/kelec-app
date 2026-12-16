import * as sharedPlatformsData from '../../src/lib/storage/sharedPlatformsData';
import AsyncStorage from "@react-native-async-storage/async-storage";
import CarModel from "../../src/lib/clients/cars/carModel";
import Account, { CarMaker } from "../../src/lib/clients/accounts/account";
import UserAccount from "../../src/lib/clients/accounts/userAccount";
import { render, waitFor, screen, userEvent } from "@testing-library/react-native";
import { Alert, AlertButton } from "react-native";
import { launchImageLibrary } from "react-native-image-picker";
import { captureRef } from "react-native-view-shot";
import { hasTab, selectTab } from '../../testUtils/tabs';
import App from "../../App";
import LanguageHandler from "../../src/lib/model/localization/languageHandler";

const translate = (key: string) => new LanguageHandler().getTranslation(key);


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
            // page voiture chargée : sa carte résumé (avec l'image) est affichée
            getBatteryStatus: jest.fn().mockResolvedValue({
                hasError: false,
                apiData: require('../CarView/mocks/mockRenaultBattery.json'),
            }),
            getCockpit: jest.fn().mockResolvedValue({
                hasError: false,
                apiData: require('../CarView/mocks/mockRenaultCockpit.json'),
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
const mockCaptureRef = captureRef as jest.Mock;
const pickedPhoto = { assets: [{ base64: 'photo', width: 4000, height: 3000 }] };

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

    // pas encore de photo : la galerie s'ouvre directement, puis l'écran de recadrage
    mockLaunchImageLibrary.mockResolvedValueOnce(pickedPhoto);
    await userSetup.press(screen.getByTestId('changeCarImageButton'));
    await waitFor(() => expect(screen.getByTestId('carPhotoCropFrame')).toBeDefined());
    expect(mockLaunchImageLibrary).toHaveBeenCalledWith(expect.objectContaining({ mediaType: 'photo', includeBase64: true }));
    // rien n'est enregistré avant la confirmation
    expect(await AsyncStorage.getItem('vin1/image')).toBe('image1');

    await userSetup.press(screen.getByTestId('carPhotoCropConfirm'));

    // l'image enregistrée est la capture du cadre, toujours en PNG (transparence ; le mock renvoie « cropped »)
    await waitFor(() => expect(displayedImage()).toBe('data:image/jpeg;base64,cropped'));
    expect(mockCaptureRef).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ format: 'png', result: 'base64' }));
    expect(await AsyncStorage.getItem('vin1/image')).toBe('cropped');
    expect(screen.queryByTestId('carPhotoCropFrame')).toBeNull();
    expect(alert).not.toHaveBeenCalled();

    // avec une photo : choix entre [annuler, image d'origine, autre photo]
    await userSetup.press(screen.getByTestId('changeCarImageButton'));
    await waitFor(() => expect(alert).toHaveBeenCalledTimes(1));
    const buttons = alert.mock.calls[0][2] as AlertButton[];
    expect(buttons.map(button => button.text)).toEqual([expect.any(String), translate('restoreCarImage'), translate('chooseCarPhoto')]);
    expect(buttons[0].style).toBe('cancel');

    await buttons[1].onPress?.();
    await waitFor(() => expect(displayedImage()).toBe('data:image/jpeg;base64,image1'));
    expect(await AsyncStorage.getItem('vin1/image')).toBe('image1');
    expect(await AsyncStorage.getItem('vin1/originalImage')).toBeNull();
});

test("un appui sur l'image reprend le recadrage avec la photo d'origine et le dernier cadrage", async () => {
    const userSetup = userEvent.setup();
    await openProfile();

    // sans photo de l'utilisateur, l'image fait comme le bouton « Image » : galerie
    mockLaunchImageLibrary.mockResolvedValueOnce(pickedPhoto);
    await userSetup.press(screen.getByTestId('carImage-vin1'));
    await waitFor(() => expect(screen.getByTestId('carPhotoShapeRound')).toBeDefined());
    expect(mockLaunchImageLibrary).toHaveBeenCalledTimes(1);
    await userSetup.press(screen.getByTestId('carPhotoShapeRound'));
    mockCaptureRef.mockResolvedValueOnce('iVBORw0KGgoround');
    await userSetup.press(screen.getByTestId('carPhotoCropConfirm'));
    await waitFor(() => expect(displayedImage()).toBe('data:image/png;base64,iVBORw0KGgoround'));

    // photo de l'utilisateur : l'appui rouvre le recadrage, sans la galerie, avec la forme choisie
    await userSetup.press(screen.getByTestId('carImage-vin1'));
    await waitFor(() => expect(screen.getByTestId('carPhotoCropFrame')).toBeDefined());
    expect(mockLaunchImageLibrary).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('carPhotoShapeRound').props.accessibilityState).toEqual({ selected: true });

    // on repasse en carré : nouvelle capture, la photo d'origine est toujours gardée
    await userSetup.press(screen.getByTestId('carPhotoShapeSquare'));
    await userSetup.press(screen.getByTestId('carPhotoCropConfirm'));
    await waitFor(() => expect(displayedImage()).toBe('data:image/jpeg;base64,cropped'));
    expect(mockCaptureRef).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ format: 'png' }));
    expect(JSON.parse((await AsyncStorage.getItem('vin1/customImageSource'))!)).toEqual({
        width: 4000, height: 3000, crop: { zoom: 1, x: 0, y: 0, shape: 'square' },
    });
});

test("une photo ronde est enregistrée en PNG (coins transparents)", async () => {
    const userSetup = userEvent.setup();
    await openProfile();
    const roundPng = 'iVBORw0KGgoround';
    mockCaptureRef.mockResolvedValueOnce(roundPng);

    mockLaunchImageLibrary.mockResolvedValueOnce(pickedPhoto);
    await userSetup.press(screen.getByTestId('changeCarImageButton'));
    await waitFor(() => expect(screen.getByTestId('carPhotoShapeRound')).toBeDefined());
    await userSetup.press(screen.getByTestId('carPhotoShapeRound'));
    expect(screen.getByTestId('carPhotoShapeRound').props.accessibilityState).toEqual({ selected: true });
    await userSetup.press(screen.getByTestId('carPhotoCropConfirm'));

    await waitFor(() => expect(displayedImage()).toBe('data:image/png;base64,' + roundPng));
    expect(mockCaptureRef).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ format: 'png' }));
});

test("fermer le recadrage ne change pas l'image", async () => {
    const userSetup = userEvent.setup();
    await openProfile();

    mockLaunchImageLibrary.mockResolvedValueOnce(pickedPhoto);
    await userSetup.press(screen.getByTestId('changeCarImageButton'));
    await waitFor(() => expect(screen.getByTestId('carPhotoCropCancel')).toBeDefined());
    await userSetup.press(screen.getByTestId('carPhotoCropCancel'));

    await waitFor(() => expect(screen.queryByTestId('carPhotoCropFrame')).toBeNull());
    expect(mockCaptureRef).not.toHaveBeenCalled();
    expect(await AsyncStorage.getItem('vin1/image')).toBe('image1');
});

test("annuler la galerie ne change pas l'image", async () => {
    const userSetup = userEvent.setup();
    await openProfile();

    await userSetup.press(screen.getByTestId('changeCarImageButton'));

    await waitFor(() => expect(mockLaunchImageLibrary).toHaveBeenCalled());
    expect(await AsyncStorage.getItem('vin1/image')).toBe('image1');
    expect(await AsyncStorage.getItem('vin1/originalImage')).toBeNull();
});

test("la page voiture affiche la nouvelle image sans redémarrer l'app", async () => {
    const userSetup = userEvent.setup();
    await openProfile();

    mockLaunchImageLibrary.mockResolvedValueOnce(pickedPhoto);
    await userSetup.press(screen.getByTestId('changeCarImageButton'));
    await waitFor(() => expect(screen.getByTestId('carPhotoCropConfirm')).toBeDefined());
    await userSetup.press(screen.getByTestId('carPhotoCropConfirm'));
    await waitFor(() => expect(displayedImage()).toBe('data:image/jpeg;base64,cropped'));

    await selectTab('cars');
    await waitFor(() => {
        const summaryImage = screen.getByTestId('summaryCard').findAllByType(require('react-native').Image)[0];
        expect(summaryImage.props.source.uri).toBe('data:image/jpeg;base64,cropped');
    });

    // roue crantée : écran du modèle de la voiture
    await userSetup.press(screen.getByTestId('openModalButton'));
    await waitFor(() => expect(screen.getByTestId('carTypeImage').props.source.uri).toBe('data:image/jpeg;base64,cropped'));
});
