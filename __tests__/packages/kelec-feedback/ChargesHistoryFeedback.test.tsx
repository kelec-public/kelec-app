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



// la question du nouvel historique, posée sur l'écran d'historique des charges
const mockJSONBatteryStatus = require('../../CarView/mocks/mockRenaultBattery.json');
// décembre 2023 : une charge DC le 22 (50 kWh), une charge AC le 23 (32,25 kWh) ; novembre : une charge
const mockJSONChargesHistory = require('../../CarView/mocks/mockRenaultCharges.json');

const openHistory = async () => {
    mockGetBatteryStatus.mockResolvedValueOnce({ hasError: false, apiData: mockJSONBatteryStatus });
    mockGetChargesHistory.mockResolvedValueOnce({ hasError: false, apiData: mockJSONChargesHistory });

    const user = userEvent.setup();
    render(<App />);
    await user.press(await screen.findByTestId('ChargesCard'));
    await screen.findByTestId('ChargesView');
    return user;
};

// le vrai client Kelec (mocké globalement dans jest.setup.js), avec un fetch simulé
jest.mock('../../../src/lib/clients/kelec-api/kelecApiHandler', () => jest.requireActual('../../../src/lib/clients/kelec-api/kelecApiHandler'));

const mockFetch = jest.fn();
global.fetch = mockFetch;

beforeEach(() => {
    mockFetch.mockReset();
    mockFetch.mockResolvedValue({ status: 201, json: async () => ({ status: 'ok' }) });
});

const setOpenings = (openings: number, done = false) =>
    AsyncStorage.setItem('feedback/new-charge-interface', JSON.stringify({ openings, done }));
const storedFeedback = async () => JSON.parse((await AsyncStorage.getItem('feedback/new-charge-interface'))!);
const formCalls = () => mockFetch.mock.calls.filter(([url]) => String(url).includes('/forms/'));

test('feedback: not asked before the 10th opening', async () => {
    await setOpenings(8);
    await openHistory();
    await waitFor(async () => expect((await storedFeedback()).openings).toBe(9));
    expect(screen.queryByTestId('feedbackChoice580f643a')).toBeNull();
});

test('feedback: asked at the 10th opening, the answer is sent once', async () => {
    await setOpenings(9);
    const user = await openHistory();

    await user.press(await screen.findByTestId('feedbackChoice580f643a'));
    await waitFor(() => expect(formCalls()).toHaveLength(1));

    const [url, init] = formCalls()[0];
    expect(url).toBe('https://api.kelec.app/api/v1/forms/new-charge-interface/responses');
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body);
    expect(body.answers).toEqual({ '8238b681': '580f643a' });
    expect(body.platform).toBe('ios');
    expect(typeof body.app_version).toBe('string');
    expect(typeof body.language).toBe('string');
    expect(await storedFeedback()).toMatchObject({ openings: 10, done: true });
    await waitFor(() => expect(screen.queryByTestId('feedbackChoice580f643a')).toBeNull());
});

test('feedback: "I don\'t like it" sends the other choice', async () => {
    await setOpenings(12);
    const user = await openHistory();
    await user.press(await screen.findByTestId('feedbackChoicebf3bfc0a'));
    await waitFor(() => expect(formCalls()).toHaveLength(1));
    expect(JSON.parse(formCalls()[0][1].body).answers).toEqual({ '8238b681': 'bf3bfc0a' });
});

test('feedback: a failed send is not retried', async () => {
    mockFetch.mockRejectedValue(new Error('network'));
    await setOpenings(9);
    const user = await openHistory();
    await user.press(await screen.findByTestId('feedbackChoice580f643a'));
    await waitFor(() => expect(formCalls()).toHaveLength(1));
    expect((await storedFeedback()).done).toBe(true);
});

test('feedback: closed without answering, asked again at the next opening', async () => {
    await setOpenings(9);
    const user = await openHistory();
    await user.press(await screen.findByTestId('feedbackClose'));
    await waitFor(() => expect(screen.queryByTestId('feedbackChoice580f643a')).toBeNull());
    expect(formCalls()).toHaveLength(0);
    expect(await storedFeedback()).toMatchObject({ openings: 10, done: false });
});

test('feedback: never asked again after an answer', async () => {
    await setOpenings(20, true);
    await openHistory();
    await waitFor(async () => expect((await storedFeedback()).openings).toBe(21));
    expect(screen.queryByTestId('feedbackChoice580f643a')).toBeNull();
});
