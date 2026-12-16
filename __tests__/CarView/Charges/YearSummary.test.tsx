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

// une charge par mois, de janvier à mai 2023 (le 10, à midi)
const fiveMonths = [0, 1, 2, 3, 4].map(month => ({
    chargeStartDate: new Date(Date.UTC(2023, month, 10, 12)).toISOString(),
    chargeEndDate: new Date(Date.UTC(2023, month, 10, 13)).toISOString(),
    chargeDuration: 60,
    chargeStartBatteryLevel: 20,
    chargeEndBatteryLevel: 40 + month,
    chargeEnergyRecovered: 10 + month,
    chargeEndStatus: "ok",
}));

const openHistory = async (charges: unknown[] = mockJSONChargesHistory) => {
    mockGetBatteryStatus.mockResolvedValueOnce({ hasError: false, apiData: mockJSONBatteryStatus });
    mockGetChargesHistory.mockResolvedValueOnce({ hasError: false, apiData: charges });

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
    expect(screen.getByTestId('summaryYear').props.children).toBe('2023');
    expect(screen.getByTestId('summaryTotalCount').props.children).toBe(3);
    // nombres, puis unités dans un <Text> plus petit
    const time = screen.getByTestId('summaryTotalTime').props.children;
    expect([time[0], time[2]]).toEqual([16, '26']);
    expect([time[1].props.children, time[3].props.children]).toEqual(['h ', 'min']);
    const energy = screen.getByTestId('summaryTotalEnergy').props.children;
    expect(energy[0]).toMatch(/^105[.,]5$/); // format de la langue de l'app
    expect(energy[1].props.children).toBe(' kWh');

    // barres en dégradé pour les mois avec des charges, barre grise sinon
    expect(screen.getByTestId('yearChartBar10').props.colors).toBeDefined();
    expect(screen.getByTestId('yearChartBar11').props.colors).toBeDefined();
    expect(screen.getByTestId('yearChartBar0').props.colors).toBeUndefined();

    // donnée tracée : énergie
    const title = () => screen.getByTestId('summaryMetricTitle').props.children;
    const countTitle = title();
    await user.press(screen.getByTestId('summaryMetricButton'));
    await user.press(await screen.findByTestId('summaryMetricSheetChoiceenergy'));
    await waitFor(() => expect(title()).not.toBe(countTitle));

    // une seule année dans l'historique : pas de « depuis le début »
    await user.press(screen.getByTestId('summaryYearButton'));
    await screen.findByTestId('summaryYearSheetChoice2023');
    expect(screen.queryByTestId('summaryYearSheetChoice2022')).toBeNull();
    expect(screen.queryByTestId('summaryYearSheetChoiceall')).toBeNull();
});

test('year summary: the chosen metric is saved and shown again at the next opening', async () => {
    const user = await openHistory();
    await screen.findByTestId('yearSummary');
    const countTitle = screen.getByTestId('summaryMetricTitle').props.children;

    await user.press(screen.getByTestId('summaryMetricButton'));
    await user.press(await screen.findByTestId('summaryMetricSheetChoiceenergy'));
    await waitFor(async () => expect(await AsyncStorage.getItem('chargesSummaryMetric')).toBe('energy'));
    const energyTitle = screen.getByTestId('summaryMetricTitle').props.children;
    expect(energyTitle).not.toBe(countTitle);

    // réouverture de l'app
    screen.unmount();
    await openHistory();
    await screen.findByTestId('yearSummary');
    await waitFor(() => expect(screen.getByTestId('summaryMetricTitle').props.children).toBe(energyTitle));
});

const monthTitles = () => screen.queryAllByTestId('chargeIndexTitle').map(title => title.props.children);
const expandedMonthsEnergies = () => screen.queryAllByTestId('kwhChargedText').map(text => text.props.children[0]);

test('year summary: touching a bar expands only its month', async () => {
    const user = await openHistory();
    await screen.findByTestId('yearSummary');

    // décembre (premier mois) déplié, novembre replié
    expect(expandedMonthsEnergies()).toEqual(["32.25", "50.00"]);

    await user.press(screen.getByTestId('yearChartColumn10'));
    await waitFor(() => expect(expandedMonthsEnergies()).toEqual(["23.20"]));

    // un mois sans charge ne fait rien
    expect(screen.getByTestId('yearChartColumn0').props.accessibilityState?.disabled).toBe(true);

    // le chevron replie et déplie toujours les mois
    await user.press(screen.getAllByTestId('chargeIndexArrow')[0]);
    await waitFor(() => expect(expandedMonthsEnergies()).toEqual(["32.25", "50.00", "23.20"]));
});

test('year summary: touching the bar of a month not loaded yet loads the list up to it', async () => {
    const user = await openHistory(fiveMonths);
    await screen.findByTestId('yearSummary');

    // 2 mois chargés au départ : mai, avril
    expect(monthTitles()).toHaveLength(2);

    // janvier : 5e mois de la liste
    await user.press(screen.getByTestId('yearChartColumn0'));
    await waitFor(() => expect(monthTitles()).toHaveLength(5));
    expect(expandedMonthsEnergies()).toEqual(["10.00"]);
});

test('year summary: "since the beginning" shows one bar per year, touching one shows that year', async () => {
    // novembre 2021, et décembre 2023 (2 charges) : 2022 sans charge
    const twoYears = mockJSONChargesHistory.map((charge: { chargeStartDate: string; chargeEndDate: string }, index: number) => index === 0
        ? { ...charge, chargeStartDate: charge.chargeStartDate.replace('2023', '2021'), chargeEndDate: charge.chargeEndDate.replace('2023', '2021') }
        : charge);
    const user = await openHistory(twoYears);
    await screen.findByTestId('yearSummary');
    expect(screen.getByTestId('summaryYear').props.children).toBe('2023');
    expect(screen.getByTestId('summaryTotalCount').props.children).toBe(2);

    await user.press(screen.getByTestId('summaryYearButton'));
    await user.press(await screen.findByTestId('summaryYearSheetChoiceall'));

    // 2021, 2022 (vide), 2023 ; totaux de tout l'historique
    await waitFor(() => expect(screen.getByTestId('summaryTotalCount').props.children).toBe(3));
    expect(['yearChartLabel0', 'yearChartLabel1', 'yearChartLabel2'].map(id => screen.getByTestId(id).props.children))
        .toEqual(['2021', '2022', '2023']);
    expect(screen.queryByTestId('yearChartLabel3')).toBeNull();
    expect(screen.getByTestId('yearChartBar1').props.colors).toBeUndefined();
    expect(screen.getByTestId('yearChartColumn1').props.accessibilityState?.disabled).toBe(true);

    // toucher 2021 affiche cette année, sans toucher à la liste des mois
    await user.press(screen.getByTestId('yearChartColumn0'));
    await waitFor(() => expect(screen.getByTestId('summaryYear').props.children).toBe('2021'));
    expect(screen.getByTestId('summaryTotalCount').props.children).toBe(1);
});
