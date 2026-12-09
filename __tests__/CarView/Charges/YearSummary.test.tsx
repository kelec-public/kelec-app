import AsyncStorage from "@react-native-async-storage/async-storage";
import App from "../../../App";
import RenaultCar from "../../../src/lib/clients/cars/renaultCar";
import Account, { CarMaker } from "../../../src/lib/clients/accounts/account";
import { render, waitFor, screen, userEvent } from "@testing-library/react-native";
import UserAccount from "../../../src/lib/clients/accounts/userAccount";
import { Alert } from "react-native";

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

test('year summary: chart and totals of the displayed charges, metric and year choices', async () => {
    const user = await openHistory();

    // 2023 : 3 charges (novembre, et deux en décembre), 986 min, 105,45 kWh
    await screen.findByTestId('yearSummary');
    expect(screen.getByTestId('summaryYear').props.children).toBe(2023);
    expect(screen.getByTestId('summaryTotalCount').props.children).toBe(3);
    expect(screen.getByTestId('summaryTotalTime').props.children).toEqual([16, 'h ', '26', 'min']);
    expect(screen.getByTestId('summaryTotalEnergy').props.children).toEqual([105.5, ' kWh']);

    // barres en dégradé pour les mois avec des charges, barre grise sinon
    expect(screen.getByTestId('yearChartBar10').props.colors).toBeDefined();
    expect(screen.getByTestId('yearChartBar11').props.colors).toBeDefined();
    expect(screen.getByTestId('yearChartBar0').props.colors).toBeUndefined();

    // donnée tracée : énergie
    expect(screen.getByTestId('summaryMetricTitle').props.children).toBe('summaryChargesCount');
    await user.press(screen.getByTestId('summaryMetricButton'));
    await user.press(await screen.findByTestId('summaryMetricSheetChoiceenergy'));
    await waitFor(() => expect(screen.getByTestId('summaryMetricTitle').props.children).toBe('summaryEnergy'));

    // une seule année dans l'historique
    await user.press(screen.getByTestId('summaryYearButton'));
    await screen.findByTestId('summaryYearSheetChoice2023');
    expect(screen.queryByTestId('summaryYearSheetChoice2022')).toBeNull();
});
