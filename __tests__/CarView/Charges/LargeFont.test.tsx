import AsyncStorage from "@react-native-async-storage/async-storage";
import App from "../../../App";
import RenaultCar from "../../../src/lib/clients/cars/renaultCar";
import Account, { CarMaker } from "../../../src/lib/clients/accounts/account";
import { fireEvent, render, screen, userEvent, within } from "@testing-library/react-native";
import React from "react";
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
const mockJSONChargesHistory = require('../mocks/mockRenaultCharges.json');

const openHistory = async (user: ReturnType<typeof userEvent.setup>) => {
    mockGetBatteryStatus.mockResolvedValueOnce({ hasError: false, apiData: mockJSONBatteryStatus });
    mockGetChargesHistory.mockResolvedValueOnce({ hasError: false, apiData: mockJSONChargesHistory });
    render(<App />);
    await screen.findByTestId('ChargesCard');
    await user.press(screen.getByTestId('ChargesCard'));
    await screen.findByTestId('ChargesView');
};


const layout = (element: Parameters<typeof fireEvent>[0], width: number) =>
    fireEvent(element, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height: 20 } } });

const hidden = { includeHiddenElements: true };

test("grande police : les totaux du mois passent sous le titre quand ils n'ont plus la place à côté", async () => {
    const user = userEvent.setup();
    await openHistory(user);
    const content = screen.getAllByTestId('chargeIndexContent')[0];
    const titleMeasure = screen.getAllByTestId('chargeIndexTitleMeasure', hidden)[0];
    const stats = screen.getAllByTestId('chargeIndexStats')[0];

    // rien de mesuré : côte à côte
    expect(content).toHaveStyle({ flexDirection: 'row' });
    layout(content, 300);
    layout(titleMeasure, 120);
    layout(stats, 150);
    expect(content).toHaveStyle({ flexDirection: 'row' });

    // le titre grossit : plus la place
    layout(titleMeasure, 200);
    layout(titleMeasure, 200);
    expect(content).toHaveStyle({ flexDirection: 'column' });
    expect(stats).toHaveStyle({ flexWrap: 'wrap' });
});

test("grande police : les stats d'une charge passent en grille de deux colonnes, sans séparateurs", async () => {
    const user = userEvent.setup();
    await openHistory(user);
    const card = screen.getAllByTestId('ChargeCard')[0];
    const statsRow = within(card).getByTestId('chargeStats');
    const keys = ['length', 'energy', 'levelDelta', 'power'];
    expect(within(statsRow).getAllByTestId('statSeparator')).toHaveLength(3);

    // 4 × 40 + 3 séparateurs : tient dans 200
    layout(statsRow, 200);
    keys.forEach(key => layout(within(card).getByTestId('chargeStat' + key), 40));
    expect(within(statsRow).getAllByTestId('statSeparator')).toHaveLength(3);
    expect(statsRow).toHaveStyle({ justifyContent: 'space-between' });

    // la police grossit : 4 × 50 + séparateurs ne tient plus
    keys.forEach(key => layout(within(card).getByTestId('chargeStat' + key), 50));
    layout(within(card).getByTestId('chargeStatpower'), 50);
    expect(within(statsRow).queryAllByTestId('statSeparator')).toHaveLength(0);
    expect(statsRow).toHaveStyle({ justifyContent: 'flex-start' });
});
