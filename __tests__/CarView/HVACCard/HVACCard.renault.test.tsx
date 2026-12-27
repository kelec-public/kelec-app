import AsyncStorage from "@react-native-async-storage/async-storage";
import RenaultCar from "../../../src/lib/clients/cars/renaultCar";
import Account, { CarMaker } from "../../../src/lib/clients/accounts/account";
import { act, render, waitFor, fireEventAsync, within } from "@testing-library/react-native";
import App from "../../../App";
import React from "react";
import { Alert, AppState, AppStateStatus } from "react-native";
import UserAccount from "../../../src/lib/clients/accounts/userAccount";
jest.useFakeTimers();
beforeEach(async () => {
    jest.useFakeTimers();
    await AsyncStorage.clear();
    const car1 = new RenaultCar('vin1', 'model1', 'image1', CarMaker.RENAULT, 'AA0001AA');
    const account: Account = new Account('email', 'passwod', CarMaker.RENAULT, car1);
    const userAccount: UserAccount = new UserAccount([account]);
    await AsyncStorage.setItem('account', JSON.stringify(userAccount));
    await AsyncStorage.setItem('kelecNextGen', "true");
});

const mockGetBatteryStatus = jest.fn();
const mockGetCockpitStatus = jest.fn();
const mockLaunchHVAC = jest.fn();
const mockStopHVAC = jest.fn();
const mockGetHVACStatus = jest.fn();
jest.mock('../../../src/lib/clients/carMakers/renaultClient', () => {
    return jest.fn().mockImplementation(() => {
        return {
            getSocLevels: jest.fn().mockResolvedValue({ status: 'unavailable' }),
            getBatteryStatus: mockGetBatteryStatus,
            getCockpit: mockGetCockpitStatus,
            getLocation: jest.fn().mockImplementation(() => {
                return {
                    hasError: true
                }
            }),
            launchHVAC: mockLaunchHVAC,
            stopHVAC: mockStopHVAC,
            getChargesHistory: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getHVACStatus: mockGetHVACStatus
        }
    });
});

const mockJSONBatteryStatus = require('../mocks/mockRenaultBattery.json');
const mockJSONCockpit = require('../mocks/mockRenaultCockpit.json');
const mockJSONHVACStatus = require('../mocks/mockRenaultHVACStatus.json');


jest.spyOn(Alert, 'alert').mockImplementation(() => { });

test('should render the HVAC card', async () => {
    const { getByTestId } = render(<App />);
    mockGetBatteryStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONBatteryStatus
    });
    mockGetCockpitStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONCockpit
    });
    mockGetHVACStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONHVACStatus
    });
    await waitFor(() => {
        expect(getByTestId('HVACCard')).toBeDefined();
    });
});


test('should open and close the modal', async () => {
    const { getByTestId } = render(<App />);
    mockGetBatteryStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONBatteryStatus
    });
    mockGetCockpitStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONCockpit
    });
    mockGetHVACStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONHVACStatus
    });
    await waitFor(() => {
        expect(getByTestId('HVACCard')).toBeDefined();
    });
    // open modal
    await fireEventAsync.press(getByTestId('HVACCardButton'));
    await waitFor(() => {
        expect(getByTestId('HVACCardLowButton')).toBeDefined();
    });
    // close modal
    await fireEventAsync.press(getByTestId('HVACModalCloseButton'));

    await waitFor(() => {
        expect(() => getByTestId('HVACCardLowButton')).toThrow();
    });
});

test('should hit low and high temperature buttons', async () => {
    const { getByTestId } = render(<App />);
    mockGetBatteryStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONBatteryStatus
    });
    mockGetCockpitStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONCockpit
    });
    mockGetHVACStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONHVACStatus
    });
    await waitFor(() => {
        expect(getByTestId('HVACCard')).toBeDefined();
    });
    // open modal
    await fireEventAsync.press(getByTestId('HVACCardButton'));

    // check both buttons are opacity 1
    const lowButton = getByTestId('HVACCardLowButton');
    const lowButtonStyle = lowButton.props.style;
    expect(lowButtonStyle).toMatchObject({ "opacity": 1 });
    const highButton = getByTestId('HVACCardHighButton');
    const highButtonStyle = highButton.props.style;
    expect(highButtonStyle).toMatchObject({ "opacity": 1 });

    // press low button until it's disabled
    await fireEventAsync.press(lowButton);
    await fireEventAsync.press(lowButton);
    await fireEventAsync.press(lowButton);
    await fireEventAsync.press(lowButton);

    await waitFor(() => {
        const temperatureText = getByTestId('temperatureText');
        expect(temperatureText.props.children).toBe("LOW");
        const lowButtonDisabled = getByTestId('HVACCardLowButton');
        //degreeText should not be displayed
        expect(() => getByTestId('degreeText')).toThrow();
    });

    // press high button until it's disabled
    await fireEventAsync.press(highButton);
    await fireEventAsync.press(highButton);
    await fireEventAsync.press(highButton);
    await fireEventAsync.press(highButton);
    await fireEventAsync.press(highButton);
    await fireEventAsync.press(highButton);
    await fireEventAsync.press(highButton);
    await fireEventAsync.press(highButton);
    await fireEventAsync.press(highButton);
    await fireEventAsync.press(highButton);

    await waitFor(() => {
        const temperatureText = getByTestId('temperatureText');
        expect(temperatureText.props.children).toBe("HIGH");
        const highButtonDisabled = getByTestId('HVACCardHighButton');
        const highButtonDisabledStyle = highButtonDisabled.props.style;
        /* expect(highButtonDisabledStyle).toMatchObject({ "opacity": 0.4 }); */
        //degreeText should be displayed
        expect(() => getByTestId('degreeText')).toThrow();
    });
});

test('should launch hvac', async () => {
    const { getByTestId } = render(<App />);
    mockGetBatteryStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONBatteryStatus
    });
    mockGetHVACStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONHVACStatus
    });
    mockGetCockpitStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONCockpit
    });
    mockLaunchHVAC.mockResolvedValueOnce(true);

    await waitFor(() => {
        expect(getByTestId('HVACCard')).toBeDefined();
    });
    // open modal
    await fireEventAsync.press(getByTestId('HVACCardButton'));
    // make sure the temp is set to default
    await waitFor(() => {
        const temperatureText = getByTestId('temperatureText');
        expect(temperatureText.props.children).toBe("21");
    });
    // press confirm button
    await fireEventAsync.press(getByTestId('confirmButton'));

    await waitFor(async () => {
        expect(Alert.alert).toHaveBeenCalledTimes(1);
        expect(Alert.alert).toHaveBeenLastCalledWith("Informations envoyées", "Le confort thermique a été lancé");
    });

    // the modal should now be closed
    await waitFor(() => {
        expect(() => getByTestId('HVACCardLowButton')).toThrow();
    });
});

test('should not load hvac', async () => {
    const previousLaunch = String(Date.now() - 120_000);
    await AsyncStorage.setItem('vin1/lastHvacLaunchAt', previousLaunch);
    const { getByTestId } = render(<App />);
    mockGetBatteryStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONBatteryStatus
    });
    mockGetCockpitStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONCockpit
    });
    mockLaunchHVAC.mockResolvedValueOnce(false);
    mockGetHVACStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONHVACStatus
    });
    await waitFor(() => {
        expect(getByTestId('HVACCard')).toBeDefined();
    });
    // open modal
    await fireEventAsync.press(getByTestId('HVACCardButton'));
    // make sure the temp is set to default
    await waitFor(() => {
        const temperatureText = getByTestId('temperatureText');
        expect(temperatureText.props.children).toBe("21");
    });
    // press confirm button
    await fireEventAsync.press(getByTestId('confirmButton'));

    await waitFor(async () => {
        expect(Alert.alert).toHaveBeenCalledTimes(2);
        expect(Alert.alert).toHaveBeenLastCalledWith("Erreur", "Erreur lors de l'envoi de la commande au serveur. Veuillez réessayer plus tard.");
    });
    expect(await AsyncStorage.getItem('vin1/lastHvacLaunchAt')).toBe(previousLaunch);

    // the modal should still be here
    await waitFor(() => {
        expect(getByTestId('HVACCardLowButton')).toBeDefined();
    });
});

test('should hvac be off', async () => {
    const { getByTestId, queryAllByTestId } = render(<App />);
    mockGetBatteryStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONBatteryStatus
    });
    mockGetCockpitStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONCockpit
    });
    mockGetHVACStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONHVACStatus
    });
    await waitFor(() => {
        expect(getByTestId('HVACCard')).toBeDefined();
        expect(getByTestId('hvacIcon')).toBeDefined();
        const amountOfAnimatedIcons = queryAllByTestId('animatedHvacIcon');
        expect(amountOfAnimatedIcons).toHaveLength(0);
        const amountOfOverlays = queryAllByTestId('hvacRunningOverlay');
        expect(amountOfOverlays).toHaveLength(0);
    });
});

test('should hvac be on', async () => {
    const { getByTestId, queryAllByTestId } = render(<App />);
    mockGetBatteryStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONBatteryStatus
    });
    mockGetCockpitStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONCockpit
    });
    const mockHVACData = { ...mockJSONHVACStatus, hvacStatus: "on" };
    mockGetHVACStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockHVACData
    });

    await waitFor(() => {
        expect(getByTestId('HVACCard')).toBeDefined();
        const amountOfIcons = queryAllByTestId('hvacIcon');
        expect(amountOfIcons).toHaveLength(0);
        expect(getByTestId('hvacRunningOverlay')).toBeDefined();
        expect(getByTestId('animatedHvacIcon')).toBeDefined();
        expect(queryAllByTestId('hvacRemainingTime')).toHaveLength(0);
    });
});
const mockHvacRefresh = (hvacStatus: 'on' | 'off') => {
    mockGetBatteryStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONBatteryStatus
    });
    mockGetCockpitStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONCockpit
    });
    mockGetHVACStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: { ...mockJSONHVACStatus, hvacStatus }
    });
};

const renderWithHvacStatus = (hvacStatus: 'on' | 'off') => {
    mockHvacRefresh(hvacStatus);
    return render(<App />);
};

test('estime la durée à partir de la commande acceptée quand la voiture confirme au retour', async () => {
    const { findByTestId, getByTestId, queryByTestId, unmount } = renderWithHvacStatus('off');
    await fireEventAsync.press(await findByTestId('HVACCardButton'));
    const sentAt = new Date('2026-12-27T08:12:00+01:00').getTime();
    jest.setSystemTime(sentAt);
    mockLaunchHVAC.mockResolvedValueOnce(true);
    await fireEventAsync.press(getByTestId('confirmButton'));
    expect(await AsyncStorage.getItem('vin1/lastHvacLaunchAt')).toBe(String(sentAt));
    expect(queryByTestId('hvacRemainingTime')).toBeNull();

    mockHvacRefresh('on');
    const onAppStateChange = jest.mocked(AppState.addEventListener).mock.lastCall![1] as (state: AppStateStatus) => void;
    await act(async () => {
        onAppStateChange('background');
        jest.setSystemTime(sentAt + 3 * 60_000);
        onAppStateChange('active');
    });
    expect(await findByTestId('hvacRemainingTime')).toHaveTextContent('≈ 7 min');
    unmount();

    // Réouverture à 08:15:45. La prochaine minute change à 08:16:00.
    jest.setSystemTime(sentAt + 225_000);
    const reopened = renderWithHvacStatus('on');
    expect(await reopened.findByTestId('hvacRemainingTime')).toHaveTextContent('≈ 7 min');
    act(() => { jest.advanceTimersByTime(15_000); });
    expect(reopened.getByTestId('hvacRemainingTime')).toHaveTextContent('≈ 6 min');
    act(() => { jest.advanceTimersByTime(6 * 60_000); });
    expect(reopened.queryByTestId('hvacRemainingTime')).toBeNull();
    expect(reopened.getByTestId('hvacRunningOverlay')).toBeDefined();
});

test('should not offer to stop hvac when it is off', async () => {
    const { getByTestId, queryByTestId } = renderWithHvacStatus('off');
    await waitFor(() => {
        expect(getByTestId('hvacIcon')).toBeDefined();
    });

    await fireEventAsync.press(getByTestId('HVACCardButton'));
    await waitFor(() => {
        expect(getByTestId('confirmButton')).toBeDefined();
    });
    expect(queryByTestId('stopButton')).toBeNull();
    expect(queryByTestId('hvacStopExperimentalWarning')).toBeNull();
});

test('should stop hvac when it is running', async () => {
    const { getByTestId } = renderWithHvacStatus('on');
    mockStopHVAC.mockResolvedValueOnce(true);
    await waitFor(() => {
        expect(getByTestId('hvacRunningOverlay')).toBeDefined();
    });

    await fireEventAsync.press(getByTestId('HVACCardButton'));
    expect(within(getByTestId('hvacStopExperimentalWarning')).getByText(/expérimental/)).toBeDefined();
    await fireEventAsync.press(getByTestId('stopButton'));

    await waitFor(() => {
        // toujours « stop » puis « cancel », quel que soit le modèle
        expect(mockStopHVAC.mock.calls.slice(-2)).toEqual([['vin1', 'stop'], ['vin1', 'cancel']]);
        expect(Alert.alert).toHaveBeenLastCalledWith("Informations envoyées", "La demande d’arrêt du confort thermique a été envoyée.");
    });
    // the modal should now be closed
    await waitFor(() => {
        expect(() => getByTestId('stopButton')).toThrow();
    });
});
