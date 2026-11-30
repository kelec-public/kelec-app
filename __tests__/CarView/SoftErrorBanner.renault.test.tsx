import AsyncStorage from "@react-native-async-storage/async-storage";
import App from "../../App";
import React from "react";
import { Alert } from "react-native";
import Account, { CarMaker } from "../../src/lib/clients/accounts/account";
import { render, waitFor, screen, fireEvent } from "@testing-library/react-native";
import RenaultCar from "../../src/lib/clients/cars/renaultCar";
import UserAccount from "../../src/lib/clients/accounts/userAccount";

jest.useFakeTimers();
beforeEach(async () => {
    jest.useFakeTimers();
    mockGetBatteryStatus.mockReset();
    mockGetCockpitStatus.mockReset();
    await AsyncStorage.clear();
    const car1 = new RenaultCar('vin1', 'model1', 'image1', CarMaker.RENAULT, 'AA0001AA');
    const account: Account = new Account('email', 'passwod', CarMaker.RENAULT, car1);
    await AsyncStorage.setItem('account', JSON.stringify(new UserAccount([account])));
    await AsyncStorage.setItem('kelecNextGen', "true");
    await AsyncStorage.setItem('vin1/batteryStatus', JSON.stringify({ hasError: false, apiData: mockJSONBatteryStatus }));
    await AsyncStorage.setItem('vin1/cockpitStatus', JSON.stringify({ hasError: false, apiData: mockJSONCockpit }));
});

const mockGetBatteryStatus = jest.fn();
const mockGetCockpitStatus = jest.fn();
jest.mock('../../src/lib/clients/carMakers/renaultClient', () => {
    return jest.fn().mockImplementation(() => {
        return {
            getSocLevels: jest.fn().mockResolvedValue({ status: 'unavailable' }),
            getBatteryStatus: mockGetBatteryStatus,
            getCockpit: mockGetCockpitStatus,
            getLocation: jest.fn().mockResolvedValue({ hasError: true }),
            getChargesHistory: jest.fn().mockResolvedValue({ hasError: true }),
            getHVACStatus: jest.fn().mockResolvedValue({ hasError: true }),
        }
    });
});

const mockJSONBatteryStatus = require('./mocks/mockRenaultBattery.json');
const mockJSONCockpit = require('./mocks/mockRenaultCockpit.json');

const TOO_MANY_REQUESTS = "Trop de requêtes ont été effectuées. Veuillez réessayer plus tard.";

test('shows a banner instead of an alert when the network fails with cached data', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    alertSpy.mockClear();
    mockGetBatteryStatus.mockResolvedValue({ hasError: true, errorMessage: "err.func.wired.overloaded" });

    render(<App />);

    await waitFor(() => {
        expect(screen.getByTestId('summaryCard')).toBeDefined();
        expect(screen.getByTestId('softErrorMessage').props.children).toBe(TOO_MANY_REQUESTS);
    });
    jest.runOnlyPendingTimers();
    expect(alertSpy).not.toHaveBeenCalled();
    expect(screen.queryAllByTestId('errorView')).toHaveLength(0);

    fireEvent.press(screen.getByTestId('softErrorDismiss'));
    expect(screen.queryAllByTestId('softErrorBanner')).toHaveLength(0);
    expect(screen.getByTestId('summaryCard')).toBeDefined();
});

test('hides the banner after a successful refresh', async () => {
    mockGetBatteryStatus.mockResolvedValueOnce({ hasError: true, errorMessage: "err.func.wired.overloaded" });

    render(<App />);

    await waitFor(() => {
        expect(screen.getByTestId('softErrorMessage').props.children).toBe(TOO_MANY_REQUESTS);
    });

    mockGetBatteryStatus.mockResolvedValueOnce({ hasError: false, apiData: mockJSONBatteryStatus });
    mockGetCockpitStatus.mockResolvedValueOnce({ hasError: false, apiData: mockJSONCockpit });
    fireEvent.press(screen.getByTestId('refreshButton'));

    await waitFor(() => {
        expect(screen.queryAllByTestId('softErrorBanner')).toHaveLength(0);
    });
});
