import * as sharedPlatformsData from '../../src/lib/storage/sharedPlatformsData';
import { fireEvent, render, screen, userEvent, waitFor } from "@testing-library/react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import Account, { CarMaker } from '../../src/lib/clients/accounts/account';
import App from '../../App';
import { Alert, Appearance, Linking } from "react-native";
import RenaultCar from '../../src/lib/clients/cars/renaultCar';
import UserAccount from '../../src/lib/clients/accounts/userAccount';
import { hasTab, isTabBarHidden, selectTab } from '../../testUtils/tabs';

const mockSaveNativeAccount = jest.fn();
jest.spyOn(sharedPlatformsData, 'saveNativeAccount').mockImplementation(mockSaveNativeAccount);
const mockSendDataToAppleWatch = jest.fn();
const mockGetWidgetsLogs = jest.fn();
jest.spyOn(sharedPlatformsData, 'sendDataToAppleWatch').mockImplementation(mockSendDataToAppleWatch);
jest.spyOn(sharedPlatformsData, 'getWidgetsLogs').mockImplementation(mockGetWidgetsLogs);
const mocksaveNativePreferences = jest.fn();
jest.spyOn(sharedPlatformsData, 'saveNativePreferences').mockImplementation(mocksaveNativePreferences);


const mockVehicleStatus = require('../CarView/mocks/mockRenaultBattery.json');
mockVehicleStatus.plugStatus = 1;
mockVehicleStatus.chargingStatus = 1;


jest.mock('../../src/lib/clients/carMakers/renaultClient', () => {
    return jest.fn().mockImplementation(() => {
        return {
            getVehicles: jest.fn().mockResolvedValue({
                vehicles: []
            }),
            getSocLevels: jest.fn().mockResolvedValue({ status: 'unavailable' }),
            getBatteryStatus: jest.fn().mockResolvedValue({
                hasError: false,
                apiData: mockVehicleStatus
            }),
            getCockpit: jest.fn().mockResolvedValue({
                hasError: false,
                apiData: require('../CarView/mocks/mockRenaultCockpit.json')
            }),
            getLocation: jest.fn().mockResolvedValue({
                hasError: false,
                apiData: require('../CarView/mocks/mockRenaultLocation.json')
            }),
            getChargesHistory: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getHVACStatus: jest.fn().mockResolvedValue({
                hasError: false,
                apiData: require('../CarView/mocks/mockRenaultHVACStatus.json')
            }),
        }
    });
});
const openURL = jest.fn();
jest.spyOn(Linking, 'openURL').mockImplementation(openURL);

jest.useFakeTimers();

beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    const car1 = new RenaultCar('vin1', 'model1', 'image1', CarMaker.RENAULT, 'AA0001AA');
    const account: Account = new Account('email', 'passwod', CarMaker.RENAULT, car1);
    const userAccount: UserAccount = new UserAccount([account]);
    await AsyncStorage.setItem('account', JSON.stringify(userAccount));
    await AsyncStorage.setItem('kelecNextGen', "true");
});

test('should render the settings view', async () => {
    render(<App />);

    await waitFor(() => {
        expect(hasTab('account')).toBe(true);
    });

    await selectTab('settings');

    await waitFor(() => {
        expect(screen.getByTestId('settingsView')).toBeDefined();
    });
});

test('should open my linkedin page', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
        expect(hasTab('account')).toBe(true);
    });

    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    const linkedinButton = screen.getByTestId('linkedinButton');
    await user.press(linkedinButton);
    await waitFor(() => {
        expect(openURL).toHaveBeenCalledWith('https://www.linkedin.com/in/kelyan-pegeotselme/');
    });
});

test('should send a feedback', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
        expect(hasTab('account')).toBe(true);
    });

    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    const feedbackButton = screen.getByTestId('testSettingRowfeedback');
    await user.press(feedbackButton);
    await waitFor(() => {
        expect(openURL).toHaveBeenCalledWith('mailto:contact@kelec.app?subject=Kelec Feedback');
    });
});

test('should help translate the app', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => expect(hasTab('account')).toBe(true));

    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    const actionButton = screen.getByTestId('testSettingRowlanguage');
    await user.press(actionButton);
    await waitFor(() => {
        expect(openURL).toHaveBeenCalledWith('https://translate.kelec.app');
    });
});

test('should help join discord server', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => expect(hasTab('account')).toBe(true));

    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    const actionButton = screen.getByTestId('testSettingRowgroup');
    await user.press(actionButton);
    await waitFor(() => {
        expect(openURL).toHaveBeenCalledWith('https://discord.gg/ntJayVBYGV');
    });
});

test('should log out', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => expect(hasTab('account')).toBe(true));

    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    const actionButton = screen.getByTestId('testSettingRowlogout');
    await user.press(actionButton);
    await waitFor(async () => {
        expect(mockSaveNativeAccount).toHaveBeenCalledWith(null);
        const account = await AsyncStorage.getItem('account');
        expect(account).toBeNull();
    });
});

test('should update the app preferences for miles', async () => {
    const user = userEvent.setup();
    render(<App />);

    // check it's km by default
    await waitFor(() => {
        const summaryCardRange = screen.getByTestId('summaryCardRange');
        expect(summaryCardRange.props.children[0]).toBe(202);
        expect(summaryCardRange.props.children[1].props.children).toBe(' km');

        const summaryCardOdometer = screen.getByTestId('summaryCardOdometer');
        expect(summaryCardOdometer.props.children[0]).toBe("30 995");
        expect(summaryCardOdometer.props.children[1].props.children).toBe(' km');
    });

    await waitFor(() => expect(hasTab('account')).toBe(true));

    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    let actionButton = screen.getByTestId('testSettingRowdirections-car');
    await user.press(actionButton);
    await waitFor(async () => {
        const appPreferences = await AsyncStorage.getItem('appPreferences');
        expect(appPreferences).toBeDefined();
        expect(JSON.parse(appPreferences ?? "")).toMatchObject({ displayMiles: true });
    });

    await selectTab('cars');
    await waitFor(() => {
        const summaryCardRange = screen.getByTestId('summaryCardRange');
        expect(summaryCardRange.props.children[0]).toBe(202);
        expect(summaryCardRange.props.children[1].props.children).toBe(' mi');

        const summaryCardOdometer = screen.getByTestId('summaryCardOdometer');
        expect(summaryCardOdometer.props.children[0]).toBe("19 259");
        expect(summaryCardOdometer.props.children[1].props.children).toBe(' mi');

        expect(mocksaveNativePreferences).toHaveBeenCalledTimes(1);
    });

    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    const signpost = screen.getByTestId('testSettingRowsignpost');
    await user.press(signpost);
    await waitFor(async () => {
        const appPreferences = await AsyncStorage.getItem('appPreferences');
        expect(JSON.parse(appPreferences ?? "")).toMatchObject({ displayMiles: true, convertToMiles: true });
    });

    await selectTab('cars');
    await waitFor(() => {
        const summaryCardRange = screen.getByTestId('summaryCardRange');
        expect(summaryCardRange.props.children[0]).toBe(126);
        expect(summaryCardRange.props.children[1].props.children).toBe(' mi');

        const summaryCardOdometer = screen.getByTestId('summaryCardOdometer');
        expect(summaryCardOdometer.props.children[0]).toBe("19 259");
        expect(summaryCardOdometer.props.children[1].props.children).toBe(' mi');
    });

    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    actionButton = screen.getByTestId('testSettingRowdirections-car');
    await user.press(actionButton);
    await waitFor(async () => {
        const appPreferences = await AsyncStorage.getItem('appPreferences');
        expect(JSON.parse(appPreferences ?? "")).toMatchObject({ displayMiles: false, convertToMiles: false });
    });

    await selectTab('cars');
    await waitFor(() => {
        const summaryCardRange = screen.getByTestId('summaryCardRange');
        expect(summaryCardRange.props.children[0]).toBe(202);
        expect(summaryCardRange.props.children[1].props.children).toBe(' km');

        expect(mocksaveNativePreferences).toHaveBeenCalledTimes(3);
    });
});

test('should update the app preferences highlightDCCharges', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => expect(hasTab('account')).toBe(true));
    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    let actionButton = screen.getByTestId('testSettingRowev-plug-ccs2');
    await user.press(actionButton);
    await waitFor(async () => {
        const appPreferences = await AsyncStorage.getItem('appPreferences');
        expect(JSON.parse(appPreferences ?? "")).toMatchObject({ highlightDCCharges: true });
    });

    actionButton = screen.getByTestId('testSettingRowev-plug-ccs2');
    await user.press(actionButton);
    await waitFor(async () => {
        const appPreferences = await AsyncStorage.getItem('appPreferences');
        expect(JSON.parse(appPreferences ?? "")).toMatchObject({ highlightDCCharges: false });
    });
});

test('should hide and show the hvac button of the widgets', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => expect(hasTab('account')).toBe(true));
    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    let actionButton = screen.getByTestId('testSettingRowwidgets');
    await user.press(actionButton);
    await waitFor(async () => {
        const appPreferences = await AsyncStorage.getItem('appPreferences');
        expect(JSON.parse(appPreferences ?? "")).toMatchObject({ widgetHvacButton: false });
    });
    expect(mocksaveNativePreferences).toHaveBeenLastCalledWith(expect.objectContaining({ widgetHvacButton: false }));

    actionButton = screen.getByTestId('testSettingRowwidgets');
    await user.press(actionButton);
    await waitFor(async () => {
        const appPreferences = await AsyncStorage.getItem('appPreferences');
        expect(JSON.parse(appPreferences ?? "")).toMatchObject({ widgetHvacButton: true });
    });
    expect(mocksaveNativePreferences).toHaveBeenLastCalledWith(expect.objectContaining({ widgetHvacButton: true }));
});

test('should update the app preferences show charging power', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => expect(hasTab('account')).toBe(true));
    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    let actionButton = screen.getByTestId('testSettingRowbolt');
    await user.press(actionButton);
    await waitFor(async () => {
        const appPreferences = await AsyncStorage.getItem('appPreferences');
        expect(JSON.parse(appPreferences ?? "")).toMatchObject({ displayChargingPower: true });
    });

    await selectTab('cars');
    await waitFor(() => expect(screen.getByTestId('chargingPowerText')).toBeDefined());

    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    actionButton = screen.getByTestId('testSettingRowbolt');
    await user.press(actionButton);
    await waitFor(async () => {
        const appPreferences = await AsyncStorage.getItem('appPreferences');
        expect(JSON.parse(appPreferences ?? "")).toMatchObject({ displayChargingPower: false });
    });

    await selectTab('cars');
    await waitFor(() => {
        expect(() => screen.getByTestId('chargingPowerText')).toThrow();
    });
});

test('should send the account to the apple watch', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => expect(hasTab('account')).toBe(true));
    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    const actionButton = screen.getByTestId('testSettingRowwatch');
    await user.press(actionButton);
    await waitFor(() => expect(mockSendDataToAppleWatch).toHaveBeenCalled());

    // le compte part sans mot de passe, et pas de mot de passe Renault (cookies de session)
    const [sentAccount, , , sentPasswords] = mockSendDataToAppleWatch.mock.calls[0];
    expect(sentAccount.cars[0].password).toBe('');
    expect(sentPasswords).toEqual({});
});

describe('export widgets logs', () => {
    test('should export widgets logs', async () => {
        const user = userEvent.setup();
        render(<App />);

        await waitFor(() => expect(hasTab('account')).toBe(true));
        await selectTab('settings');
        await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

        const actionButton = screen.getByTestId('testSettingRownewspaper');
        await user.press(actionButton);
        await waitFor(() => expect(mockGetWidgetsLogs).toHaveBeenCalled());
    });

    test('should not export empty logs', async () => {
        const user = userEvent.setup();
        render(<App />);

        const alertMock = jest.fn();
        jest.spyOn(Alert, 'alert').mockImplementation(alertMock);
        mockGetWidgetsLogs.mockImplementation(() => Promise.resolve(null));

        await waitFor(() => expect(hasTab('account')).toBe(true));
        await selectTab('settings');
        await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

        const actionButton = screen.getByTestId('testSettingRownewspaper');
        await user.press(actionButton);
        await waitFor(() => {
            expect(mockGetWidgetsLogs).toHaveBeenCalled();
            expect(alertMock).toHaveBeenCalledWith("No logs found");
        });
    });
});
describe("hide map", () => {
    test("should hide and show the map", async () => {
        const user = userEvent.setup();

        render(<App />);

        // first, check that the map is actually here
        await waitFor(async () => {
            expect(screen.getByTestId('mapCard')).toBeDefined();
        })

        await waitFor(async () => {
            expect(hasTab('account')).toBe(true);
        });

        await selectTab('settings');
        await waitFor(async () => {
            expect(screen.getByTestId('settingsView')).toBeDefined();
        });


        // Make sure map is hidden
        await waitFor(() => {
            const mapCards = screen.queryAllByTestId('mapCard');
            expect(mapCards.length).toBe(0);
        });

        // Press action button
        let actionButton = screen.getByTestId('testSettingRowmap');
        await user.press(actionButton);

        await waitFor(async () => {
            let appPreferences = await AsyncStorage.getItem('appPreferences');
            appPreferences = JSON.parse(appPreferences ?? "{}");
            expect(appPreferences).toMatchObject({ hideMap: true });
        });

        // go back to carview to check if the map is here
        await selectTab('cars');
        await waitFor(() => {
            // make sure the mapView is not here
            const mapCard = screen.queryAllByTestId('mapCard');
            expect(mapCard.length).toBe(0);
        })

        // now go back to settings to show back map
        await selectTab('settings');
        await waitFor(() => {
            expect(screen.getByTestId('settingsView')).toBeDefined();
        });

        // toggle back map
        // make sure the map is hidden
        await waitFor(() => {
            const mapCard = screen.queryAllByTestId('mapCard');
            expect(mapCard.length).toBe(0);
        });


        actionButton = screen.getByTestId('testSettingRowmap');
        await user.press(actionButton);
        await waitFor(async () => {
            let appPreferences = await AsyncStorage.getItem('appPreferences');
            appPreferences = JSON.parse(appPreferences ?? "{}");
            expect(appPreferences).toBeDefined();
            expect(appPreferences).toMatchObject({
                hideMap: false
            })
        });

        // now go back to the main CarView
        await selectTab('cars');
        await waitFor(() => {
            // map card should be here
            expect(screen.getByTestId('mapCard')).toBeDefined();
        })
    });
});

test('should display app version', async () => {
    render(<App />);

    await waitFor(() => {
        expect(hasTab('account')).toBe(true);
    });

    await selectTab('settings');

    await waitFor(() => {
        expect(screen.getByTestId('settingsView')).toBeDefined();
    });

    const pkg = require('../../package.json');
    const appVersion = screen.getByTestId('appVersion');
    expect(appVersion.props.children).toContain(pkg.version);
});

test('should display the title on top of settingsview', async () => {
    render(<App />);

    await waitFor(() => {
        expect(hasTab('account')).toBe(true);
    });

    await selectTab('settings');

    await waitFor(() => {
        expect(screen.getByTestId('settingsView')).toBeDefined();
    });

    expect(screen.getByTestId('settingsTitle').props.children).toBe('Réglages');
});

test('should open the donation page', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
        expect(hasTab('account')).toBe(true);
    });

    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    await user.press(screen.getByTestId('settingsCoffeeButton'));
    await waitFor(() => {
        expect(openURL).toHaveBeenCalledWith('https://www.paypal.com/donate/?hosted_button_id=8ZZMKEA6NTCDC');
    });
});

test('should update the app preferences merge charges', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
        expect(hasTab('account')).toBe(true);
    });

    await selectTab('settings');

    await waitFor(() => {
        expect(screen.getByTestId('settingsView')).toBeDefined();
    });

    // Enable mergeCharges
    let actionButton = screen.getByTestId('testSettingRowmerge');
    await user.press(actionButton);
    await waitFor(async () => {
        const appPreferences = await AsyncStorage.getItem('appPreferences');
        expect(appPreferences).toBeDefined();
        expect(JSON.parse(appPreferences ?? '')).toMatchObject({ mergeCharges: true });
    });

    // Disable mergeCharges
    actionButton = screen.getByTestId('testSettingRowmerge');
    await user.press(actionButton);
    await waitFor(async () => {
        const appPreferences = await AsyncStorage.getItem('appPreferences');
        expect(appPreferences).toBeDefined();
        expect(JSON.parse(appPreferences ?? '')).toMatchObject({ mergeCharges: false });
    });
});
test('should select a timezone offset', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => expect(hasTab('account')).toBe(true));
    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    await user.press(screen.getByTestId('testSettingRowaccess-time'));
    await waitFor(() => expect(screen.getByTestId('timezoneOffsetButton2')).toBeDefined());

    await user.press(screen.getByTestId('timezoneOffsetButton2'));

    await waitFor(async () => {
        const appPreferences = JSON.parse(await AsyncStorage.getItem('appPreferences') ?? "{}");
        expect(appPreferences).toMatchObject({ scheduledChargeOffset: 2 });
        expect(screen.queryAllByTestId('timezoneOffsetButton2')).toHaveLength(0);
    });

    // la valeur choisie est bien celle affichée à la réouverture
    await user.press(screen.getByTestId('testSettingRowaccess-time'));
    await waitFor(() => {
        expect(screen.getByTestId('timezoneOffsetButton2').props.accessibilityState).toMatchObject({ checked: true });
        expect(screen.getByTestId('timezoneOffsetButton0').props.accessibilityState).toMatchObject({ checked: false });
    });
});

test('should select a colour theme', async () => {
    const setColorScheme = jest.spyOn(Appearance, 'setColorScheme');
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => expect(hasTab('account')).toBe(true));
    // par défaut, l'app suit le thème du téléphone
    expect(setColorScheme).toHaveBeenLastCalledWith('auto');
    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    await user.press(screen.getByTestId('testSettingRowdark-mode'));
    await waitFor(() => expect(screen.getByTestId('colorThemeButtonauto').props.accessibilityState).toMatchObject({ checked: true }));

    await user.press(screen.getByTestId('colorThemeButtondark'));

    await waitFor(async () => {
        const appPreferences = JSON.parse(await AsyncStorage.getItem('appPreferences') ?? "{}");
        expect(appPreferences).toMatchObject({ colorTheme: 'dark' });
        expect(screen.queryAllByTestId('colorThemeButtondark')).toHaveLength(0);
        expect(setColorScheme).toHaveBeenLastCalledWith('dark');
    });
    setColorScheme.mockRestore();
});

test('should set the electricity tariff', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => { });
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => expect(hasTab('account')).toBe(true));
    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    await user.press(screen.getByTestId('testSettingRowelectrical-services'));
    await waitFor(() => expect(screen.getByTestId('noTariff')).toBeDefined());
    // la voiture concernée est rappelée sous le titre
    expect(screen.getByTestId('tariffVehicleName').props.children).toBe('model1 · AA0001AA');
    // la devise se choisit dans une feuille
    await user.press(screen.getByTestId('currencyPicker'));
    await user.press(screen.getByTestId('currencyButtonSEK'));

    // premier tarif : prix fixe, depuis le début (bouton de la liste vide)
    await user.press(screen.getByTestId('addFirstTariffButton'));
    await waitFor(() => expect(screen.getByTestId('tariffEditorView')).toBeDefined());
    await user.type(screen.getByTestId('priceInputpricePerKwh'), '1,5');
    await user.press(screen.getByTestId('saveTariffButton'));

    await waitFor(() => expect(screen.getByTestId('tariffRow0')).toBeDefined());
    // une seule voiture : ses tarifs s'ouvrent directement ; la devise est commune à toute l'app
    expect(JSON.parse(await AsyncStorage.getItem('electricityTariffs') ?? 'null')).toEqual({ currency: 'SEK' });
    const stored = { tariffs: JSON.parse(await AsyncStorage.getItem('vin1/electricityTariffs') ?? 'null') };
    expect(stored.tariffs).toMatchObject([{ validFrom: null, kind: 'flat', pricePerKwh: 1.5 }]);
    expect(stored.tariffs[0].id).toEqual(expect.any(String));

    // passage en heures pleines / creuses
    await user.press(screen.getByTestId('tariffRow0'));
    await user.press(screen.getByTestId('tariffKindpeakOffPeak'));
    await user.type(screen.getByTestId('priceInputpeakPrice'), '2');
    await user.press(screen.getByTestId('saveTariffButton'));
    // prix HC manquant : le tarif n'est pas enregistré
    expect(alert).toHaveBeenCalledWith('Erreur', expect.any(String));
    await user.type(screen.getByTestId('priceInputoffPeakPrice'), '1');
    await user.press(screen.getByTestId('saveTariffButton'));

    await waitFor(async () => {
        const updated = JSON.parse(await AsyncStorage.getItem('vin1/electricityTariffs') ?? 'null');
        expect(updated).toEqual([{
            id: stored.tariffs[0].id, validFrom: null, kind: 'peakOffPeak',
            peakPrice: 2, offPeakPrice: 1, offPeakSlots: [{ start: '22:00', end: '06:00' }],
        }]);
    });

    // retour à la liste après l'enregistrement, puis aux réglages ; la barre d'onglets reste affichée
    await waitFor(() => expect(screen.getByTestId('tariffListView')).toBeDefined());
    expect(isTabBarHidden()).toBe(false);
    // les tarifs suivants s'ajoutent avec le « + » de l'en-tête
    await user.press(screen.getByTestId('addTariffButton'));
    await waitFor(() => expect(screen.getByTestId('tariffEditorView')).toBeDefined());
    await user.press(screen.getByTestId('tariffEditorBackButton'));
    await waitFor(() => expect(screen.queryByTestId('tariffEditorView')).toBeNull());
    await user.press(screen.getByTestId('tariffListBackButton'));
    await waitFor(() => expect(screen.queryByTestId('tariffListView')).toBeNull());
    expect(screen.getByTestId('settingsView')).toBeDefined();
});

test('off-peak hours can depend on the day of the week', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => expect(hasTab('account')).toBe(true));
    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());
    await user.press(screen.getByTestId('testSettingRowelectrical-services'));
    await waitFor(() => expect(screen.getByTestId('noTariff')).toBeDefined());

    await user.press(screen.getByTestId('addFirstTariffButton'));
    await waitFor(() => expect(screen.getByTestId('tariffEditorView')).toBeDefined());
    await user.press(screen.getByTestId('tariffKindpeakOffPeak'));
    await user.type(screen.getByTestId('priceInputpeakPrice'), '2');
    await user.type(screen.getByTestId('priceInputoffPeakPrice'), '1');
    // tous les jours : une seule frise
    expect(screen.getByTestId('offPeakTimeline')).toBeDefined();

    // plus d'heures creuses le samedi ni le dimanche (0 = dimanche)
    await user.press(screen.getByTestId('slotDay0-6'));
    await user.press(screen.getByTestId('slotDay0-0'));
    expect(screen.getByTestId('slotDay0-0').props.accessibilityState).toMatchObject({ checked: false });
    // une frise par groupe de jours : lundi – vendredi, puis le week-end
    expect(screen.queryByTestId('offPeakTimeline')).toBeNull();
    expect(screen.getByTestId('offPeakSchedule0')).toBeDefined();
    expect(screen.getByTestId('offPeakSchedule1')).toBeDefined();

    // le dernier jour d'une plage ne se retire pas
    for (const day of [1, 2, 3, 4, 5]) await user.press(screen.getByTestId('slotDay0-' + day));
    expect(screen.getByTestId('slotDay0-5').props.accessibilityState).toMatchObject({ checked: true });
    for (const day of [1, 2, 3, 4]) await user.press(screen.getByTestId('slotDay0-' + day));

    await user.press(screen.getByTestId('saveTariffButton'));
    await waitFor(async () => {
        const stored = JSON.parse(await AsyncStorage.getItem('vin1/electricityTariffs') ?? 'null');
        expect(stored).toMatchObject([{
            kind: 'peakOffPeak', peakPrice: 2, offPeakPrice: 1,
            offPeakSlots: [{ start: '22:00', end: '06:00', days: [1, 2, 3, 4, 5] }],
        }]);
    });
    await waitFor(() => expect(screen.getByTestId('tariffRow0')).toBeDefined());
});

test('super off-peak hours can be enabled, edited and removed from an existing tariff', async () => {
    const original = {
        id: 'home', validFrom: null, kind: 'peakOffPeak', peakPrice: 0.3, offPeakPrice: 0.2,
        offPeakSlots: [{ start: '22:00', end: '06:00' }],
    };
    const storageKey = 'vin1/electricityTariffs';
    await AsyncStorage.setItem(storageKey, JSON.stringify([original]));
    const user = userEvent.setup();
    render(<App />);
    await waitFor(() => expect(hasTab('account')).toBe(true));
    await selectTab('settings');
    await user.press(await screen.findByTestId('testSettingRowelectrical-services'));
    await user.press(await screen.findByTestId('tariffRow0'));
    expect(screen.queryByTestId('priceInputsuperOffPeakPrice')).toBeNull();
    fireEvent(await screen.findByTestId('superOffPeakSwitch'), 'valueChange', true);
    await user.type(screen.getByTestId('priceInputsuperOffPeakPrice'), '0,1');
    await user.press(screen.getByTestId('addSuperOffPeakSlotButton'));
    await user.press(screen.getByTestId('removeSuperSlot1'));
    await user.press(screen.getByTestId('superSlotDay0-0'));
    expect(screen.getByTestId('superOffPeakSchedule1')).toBeDefined();
    expect(screen.getByTestId('offPeakSchedule1')).toBeDefined();
    await user.press(screen.getByTestId('saveTariffButton'));
    await screen.findByTestId('tariffRow0');
    expect(JSON.parse(await AsyncStorage.getItem(storageKey) ?? 'null')).toEqual([{
        ...original, superOffPeak: { price: 0.1, slots: [{ start: '02:00', end: '06:00', days: [1, 2, 3, 4, 5, 6] }] },
    }]);
    expect(screen.getByText(/02:00 → 06:00 \(4 h\)/)).toBeDefined();
    await user.press(screen.getByTestId('tariffRow0'));
    expect((await screen.findByTestId('priceInputsuperOffPeakPrice')).props.value).toBe('0.1');
    expect(screen.getByTestId('superSlotDay0-0').props.accessibilityState.checked).toBe(false);
    fireEvent(screen.getByTestId('superOffPeakSwitch'), 'valueChange', false);
    expect(screen.queryByTestId('superSlotStart0')).toBeNull();
    await user.press(screen.getByTestId('saveTariffButton'));
    await screen.findByTestId('tariffRow0');
    expect(JSON.parse(await AsyncStorage.getItem(storageKey) ?? 'null')).toEqual([original]);
});

test('with several cars, the electricity tariff is set for the chosen car', async () => {
    const car1 = new RenaultCar('vin1', 'model1', 'image1', CarMaker.RENAULT, 'AA0001AA');
    // pas de plaque : la voiture est désignée par son VIN
    const car2 = new RenaultCar('vin2', 'model2', 'image2', CarMaker.RENAULT);
    const userAccount = new UserAccount([
        new Account('email', 'passwod', CarMaker.RENAULT, car1),
        new Account('email', 'passwod', CarMaker.RENAULT, car2),
    ]);
    await AsyncStorage.setItem('account', JSON.stringify(userAccount));
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => expect(hasTab('account')).toBe(true));
    await selectTab('settings');
    await waitFor(() => expect(screen.getByTestId('settingsView')).toBeDefined());

    // choix de la voiture, puis ses tarifs
    await user.press(screen.getByTestId('testSettingRowelectrical-services'));
    await user.press(await screen.findByTestId('tariffVehicleButtonvin2'));
    await waitFor(() => expect(screen.getByTestId('noTariff')).toBeDefined());
    expect(screen.getByTestId('tariffVehicleName').props.children).toBe('model2 · vin2');
    await user.press(screen.getByTestId('addFirstTariffButton'));
    await waitFor(() => expect(screen.getByTestId('tariffEditorView')).toBeDefined());
    await user.type(screen.getByTestId('priceInputpricePerKwh'), '0,3');
    await user.press(screen.getByTestId('saveTariffButton'));
    await waitFor(() => expect(screen.getByTestId('tariffRow0')).toBeDefined());

    expect(JSON.parse(await AsyncStorage.getItem('vin2/electricityTariffs') ?? 'null'))
        .toMatchObject([{ validFrom: null, kind: 'flat', pricePerKwh: 0.3 }]);
    expect(await AsyncStorage.getItem('vin1/electricityTariffs')).toBeNull();

    // l'autre voiture n'a toujours pas de tarif
    await user.press(screen.getByTestId('tariffListBackButton'));
    await waitFor(() => expect(screen.queryByTestId('tariffListView')).toBeNull());
    await user.press(screen.getByTestId('testSettingRowelectrical-services'));
    await user.press(await screen.findByTestId('tariffVehicleButtonvin1'));
    await waitFor(() => expect(screen.getByTestId('noTariff')).toBeDefined());
});
