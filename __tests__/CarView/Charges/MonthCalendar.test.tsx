import AsyncStorage from "@react-native-async-storage/async-storage";
import App from "../../../App";
import RenaultCar from "../../../src/lib/clients/cars/renaultCar";
import Account, { CarMaker } from "../../../src/lib/clients/accounts/account";
import { render, waitFor, screen, userEvent } from "@testing-library/react-native";
import UserAccount from "../../../src/lib/clients/accounts/userAccount";
import { Alert, StyleSheet } from "react-native";

jest.useFakeTimers();

beforeEach(async () => {
    await AsyncStorage.clear();
    const car1 = new RenaultCar('vin1', 'model1', 'image1', CarMaker.RENAULT, 'AA0001AA');
    const account: Account = new Account('email', 'passwod', CarMaker.RENAULT, car1);
    const userAccount: UserAccount = new UserAccount([account]);
    await AsyncStorage.setItem('account', JSON.stringify(userAccount));
    await AsyncStorage.setItem('kelecNextGen', "true");
    await AsyncStorage.setItem('appPreferences', JSON.stringify({ highlightDCCharges: true }));
});

const mockGetBatteryStatus = jest.fn();
const mockGetChargesHistory = jest.fn();

jest.mock('../../../src/lib/clients/carMakers/renaultClient', () => {
    return jest.fn().mockImplementation(() => {
        return {
            getSocLevels: jest.fn().mockResolvedValue({ status: 'unavailable' }),
            getBatteryStatus: mockGetBatteryStatus,
            getCockpit: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getLocation: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getChargesHistory: mockGetChargesHistory
        }
    });
});

jest.spyOn(Alert, 'alert').mockImplementation(() => { });



const mockJSONBatteryStatus = require('../mocks/mockRenaultBattery.json');
// décembre 2023 : une charge DC le 22 (50 kWh), une charge AC le 23 (32,25 kWh) ; novembre : une charge
const mockJSONChargesHistory = require('../mocks/mockRenaultCharges.json');

const openHistory = async () => {
    mockGetBatteryStatus.mockResolvedValueOnce({ hasError: false, apiData: mockJSONBatteryStatus });
    mockGetChargesHistory.mockResolvedValueOnce({ hasError: false, apiData: mockJSONChargesHistory });

    const user = userEvent.setup();
    render(<App />);
    await user.press(await screen.findByTestId('ChargesCard'));
    await screen.findByTestId('ChargesView');
    return user;
};

const displayedEnergies = () => screen.queryAllByTestId('kwhChargedText').map(text => text.props.children[0]);

test('calendar view: selecting a day shows only its charges', async () => {
    const user = await openHistory();

    // calendrier par défaut, aucun jour sélectionné : toutes les charges du mois (décembre, déplié)
    await screen.findByTestId('monthCalendar');
    expect(displayedEnergies()).toEqual(["32.25", "50.00"]);

    // éclair sous les jours avec une charge : bleu pour la charge DC (préférence active), vert sinon
    const boltColour = (day: number) => StyleSheet.flatten(screen.getByTestId('calendarDayCharge' + day).props.style).color;
    expect(boltColour(22)).toBe('#82A9F1');
    expect(boltColour(23)).toBe('#63D2A3');
    expect(screen.queryByTestId('calendarDayCharge21')).toBeNull();

    await user.press(screen.getByTestId('calendarDay22'));
    await waitFor(() => expect(displayedEnergies()).toEqual(["50.00"]));

    // un autre jour remplace la sélection
    await user.press(screen.getByTestId('calendarDay23'));
    await waitFor(() => expect(displayedEnergies()).toEqual(["32.25"]));

    // retoucher le jour sélectionné le désélectionne
    await user.press(screen.getByTestId('calendarDay23'));
    await waitFor(() => expect(displayedEnergies()).toEqual(["32.25", "50.00"]));

    // un jour sans charge ne se sélectionne pas : toutes les charges restent affichées
    expect(screen.getByTestId('calendarDay10').props.accessibilityState.disabled).toBe(true);
    await user.press(screen.getByTestId('calendarDay10'));
    expect(displayedEnergies()).toEqual(["32.25", "50.00"]);
});

test('list view: chosen for every month and remembered', async () => {
    const user = await openHistory();
    await screen.findByTestId('monthCalendar');

    await user.press(screen.getByTestId('calendarDay22'));
    await waitFor(() => expect(displayedEnergies()).toEqual(["50.00"]));

    // la vue liste montre les barres et toutes les charges du mois
    await user.press(screen.getByTestId('monthListViewButton'));
    await screen.findByTestId('monthBars');
    expect(screen.queryByTestId('monthCalendar')).toBeNull();
    expect(displayedEnergies()).toEqual(["32.25", "50.00"]);

    // enregistrée dans les préférences
    await waitFor(async () => {
        const saved = JSON.parse((await AsyncStorage.getItem('appPreferences'))!);
        expect(saved.chargesMonthView).toBe('list');
    });

    // un autre mois déplié est aussi en vue liste
    await user.press(screen.getAllByTestId('chargeIndexArrow')[1]);
    await waitFor(() => expect(screen.getAllByTestId('monthBars')).toHaveLength(2));
});

test('list view is restored at the next opening', async () => {
    await AsyncStorage.setItem('appPreferences', JSON.stringify({ chargesMonthView: 'list' }));
    await openHistory();

    await screen.findByTestId('monthBars');
    expect(screen.queryByTestId('monthCalendar')).toBeNull();
});
