import AsyncStorage from "@react-native-async-storage/async-storage";
import App from "../../App";
import React from "react";
import Account, { CarMaker } from "../../src/lib/clients/accounts/account";
import { render, waitFor, fireEventAsync } from "@testing-library/react-native";
import RenaultCar from "../../src/lib/clients/cars/renaultCar";
import { selectTab } from '../../testUtils/tabs';
import UserAccount from "../../src/lib/clients/accounts/userAccount";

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
const mockGetLocationStatus = jest.fn();
const mockGetChargeSettings = jest.fn();
const mockGetSocLevels = jest.fn().mockResolvedValue({ status: 'unavailable' });
jest.mock('../../src/lib/clients/carMakers/renaultClient', () => {
    return jest.fn().mockImplementation(() => {
        return {
            getBatteryStatus: mockGetBatteryStatus,
            getCockpit: mockGetCockpitStatus,
            getLocation: mockGetLocationStatus,
            getChargesHistory: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getChargeSettings: mockGetChargeSettings,
            getSocLevels: mockGetSocLevels
        }
    });
});

const mockJSONBatteryStatus = require('./mocks/mockRenaultBattery.json');
const mockJSONCockpit = require('./mocks/mockRenaultCockpit.json');
const mockJSONChargesSettings = require('./mocks/mockRenaultChargeSettings.json');

test('should render the car view', async () => {
    const { getByTestId, queryAllByTestId } = render(<App />);
    mockGetBatteryStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONBatteryStatus
    });
    mockGetCockpitStatus.mockResolvedValueOnce({
        hasError: false,
        apiData: mockJSONCockpit
    });
    mockGetLocationStatus.mockResolvedValueOnce({
        hasError: true,
    });
    mockGetChargeSettings.mockResolvedValueOnce({
        hasError: true
    });

    await waitFor(() => {
        expect(getByTestId('batteryCard')).toBeDefined();
        // check the battery level
        expect(getByTestId('batteryPercentage').props.children).toBe(56); // 56% soc

        const nextCharge = queryAllByTestId('shouldDisplayNextCharge');
        expect(nextCharge).toHaveLength(0);
    });
});

describe('should display next charge', () => {

    test('should display next charge for delayed charge', async () => {
        const { getByTestId } = render(<App />);
        mockGetBatteryStatus.mockResolvedValueOnce({
            hasError: false,
            apiData: mockJSONBatteryStatus
        });
        mockGetCockpitStatus.mockResolvedValueOnce({
            hasError: false,
            apiData: mockJSONCockpit
        });
        mockGetLocationStatus.mockResolvedValueOnce({
            hasError: true,
        });
        mockGetChargeSettings.mockResolvedValueOnce({
            hasError: false,
            apiData: mockJSONChargesSettings
        });
        await waitFor(() => {
            expect(getByTestId('batteryCard')).toBeDefined();
            // check the battery level
            expect(getByTestId('batteryPercentage').props.children).toBe(56); // 56% soc

            const nextChargeDate = getByTestId('nextChargeDate');
            const oracleTime = new Date();
            oracleTime.setHours(23);
            oracleTime.setMinutes(45);
            const strTime = oracleTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const expectedNextCharge = "mardi à " + strTime;
            expect(nextChargeDate.props.children).toBe(expectedNextCharge);
        });
    });

    test('should display next charge for scheduled charge with one schedule', async () => {
        const mockScheduledCharge = require('./mocks/mockRenaultChargeSettings/mockRenaultChargeSettingsSchedulded.json');
        const { getByTestId } = render(<App />);
        mockGetBatteryStatus.mockResolvedValueOnce({
            hasError: false,
            apiData: mockJSONBatteryStatus
        });
        mockGetCockpitStatus.mockResolvedValueOnce({
            hasError: false,
            apiData: mockJSONCockpit
        });
        mockGetLocationStatus.mockResolvedValueOnce({
            hasError: true,
        });
        mockGetChargeSettings.mockResolvedValueOnce({
            hasError: false,
            apiData: mockScheduledCharge
        });
        await waitFor(() => {
            expect(getByTestId('batteryCard')).toBeDefined();
            // check the battery level
            expect(getByTestId('batteryPercentage').props.children).toBe(56); // 56% soc

            const nextChargeDate = getByTestId('nextChargeDate');
            const oracleTime = new Date();
            oracleTime.setHours(2);
            oracleTime.setMinutes(39);
            const strTime = oracleTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const expectedNextCharge = "lundi à " + strTime;
            expect(nextChargeDate.props.children).toBe(expectedNextCharge);
        });
    });


    test('should display next charge for scheduled charge with two schedules', async () => {
        const mockScheduledCharge = require('./mocks/mockRenaultChargeSettings/mockRenaultChargeSettingsSchedulded.json');
        mockScheduledCharge.schedules[1].activated = true
        const { getByTestId } = render(<App />);
        mockGetBatteryStatus.mockResolvedValueOnce({
            hasError: false,
            apiData: mockJSONBatteryStatus
        });
        mockGetCockpitStatus.mockResolvedValueOnce({
            hasError: false,
            apiData: mockJSONCockpit
        });
        mockGetLocationStatus.mockResolvedValueOnce({
            hasError: true,
        });
        mockGetChargeSettings.mockResolvedValueOnce({
            hasError: false,
            apiData: mockScheduledCharge
        });
        await waitFor(() => {
            expect(getByTestId('batteryCard')).toBeDefined();
            // check the battery level
            expect(getByTestId('batteryPercentage').props.children).toBe(56); // 56% soc

            const nextChargeDate = getByTestId('nextChargeDate');
            const oracleTime = new Date();
            oracleTime.setHours(22);
            oracleTime.setMinutes(53);
            const strTime = oracleTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const expectedNextCharge = "samedi à " + strTime;
            expect(nextChargeDate.props.children).toBe(expectedNextCharge);
        });
    });

    test('should display next charge for scheduled charge with two schedules with a schedule for the same day', async () => {
        const mockScheduledCharge = require('./mocks/mockRenaultChargeSettings/mockRenaultChargeSettingsSchedulded.json');
        mockScheduledCharge.dateTime = "2024-11-09T21:46:50.7384423Z"; // saturday
        mockScheduledCharge.schedules[1].saturday.startTime = "T14:22Z"; // start day is before the current time, should skip to the next schedule
        mockScheduledCharge.schedules[1].activated = true
        const { getByTestId } = render(<App />);
        mockGetBatteryStatus.mockResolvedValueOnce({
            hasError: false,
            apiData: mockJSONBatteryStatus
        });
        mockGetCockpitStatus.mockResolvedValueOnce({
            hasError: false,
            apiData: mockJSONCockpit
        });
        mockGetLocationStatus.mockResolvedValueOnce({
            hasError: true,
        });
        mockGetChargeSettings.mockResolvedValueOnce({
            hasError: false,
            apiData: mockScheduledCharge
        });
        await waitFor(() => {
            expect(getByTestId('batteryCard')).toBeDefined();
            // check the battery level
            expect(getByTestId('batteryPercentage').props.children).toBe(56); // 56% soc

            const nextChargeDate = getByTestId('nextChargeDate');
            const oracleTime = new Date();
            oracleTime.setHours(22);
            oracleTime.setMinutes(53);
            const strTime = oracleTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const expectedNextCharge = "dimanche à " + strTime;
            expect(nextChargeDate.props.children).toBe(expectedNextCharge);
        });
    });
});

describe('negative charging power popup', () => {
    const meganeCarType = {
        brand: { name: 'RENAULT', display_name: 'Renault' },
        model: { name: 'megane_e_tech', display_name: 'Megane E-Tech', engine_type: '' },
        battery: { size: 60, max_ac_power: 7, max_dc_power: -1 },
        chargingLimit: 80
    };
    // batteryLevel (90) > chargingLimit (80) → getChargingPower returns negative
    const batteryPluggedOverLimit = { ...mockJSONBatteryStatus, batteryLevel: 90, plugStatus: 1, chargingStatus: 1.0 };
    // batteryLevel (70) < chargingLimit (80) → getChargingPower returns positive
    const batteryPluggedUnderLimit = { ...mockJSONBatteryStatus, batteryLevel: 70, plugStatus: 1, chargingStatus: 1.0 };

    test('should display popup when charging power is negative', async () => {
        await AsyncStorage.setItem('vin1/carType', JSON.stringify(meganeCarType));
        const { getByTestId } = render(<App />);
        mockGetBatteryStatus.mockResolvedValueOnce({ hasError: false, apiData: batteryPluggedOverLimit });
        mockGetCockpitStatus.mockResolvedValueOnce({ hasError: false, apiData: mockJSONCockpit });
        mockGetLocationStatus.mockResolvedValueOnce({ hasError: true });
        mockGetChargeSettings.mockResolvedValueOnce({ hasError: true });

        await waitFor(() => {
            expect(getByTestId('negativeChargingPowerPopup')).toBeDefined();
        });
    });

    test('should not display popup when charging power is positive', async () => {
        await AsyncStorage.setItem('vin1/carType', JSON.stringify(meganeCarType));
        const { queryAllByTestId } = render(<App />);
        mockGetBatteryStatus.mockResolvedValueOnce({ hasError: false, apiData: batteryPluggedUnderLimit });
        mockGetCockpitStatus.mockResolvedValueOnce({ hasError: false, apiData: mockJSONCockpit });
        mockGetLocationStatus.mockResolvedValueOnce({ hasError: true });
        mockGetChargeSettings.mockResolvedValueOnce({ hasError: true });

        await waitFor(() => {
            expect(queryAllByTestId('negativeChargingPowerPopup')).toHaveLength(0);
        });
    });
});

describe('fond animé pendant la charge', () => {
    const renderWithBattery = (battery: object) => {
        const utils = render(<App />);
        mockGetBatteryStatus.mockResolvedValueOnce({ hasError: false, apiData: battery });
        mockGetCockpitStatus.mockResolvedValueOnce({ hasError: false, apiData: mockJSONCockpit });
        mockGetLocationStatus.mockResolvedValueOnce({ hasError: true });
        mockGetChargeSettings.mockResolvedValueOnce({ hasError: true });
        return utils;
    };

    test('branchée et en charge : le fond est animé', async () => {
        const { getByTestId } = renderWithBattery({ ...mockJSONBatteryStatus, plugStatus: 1, chargingStatus: 1.0 });
        await waitFor(() => {
            expect(getByTestId('chargingBackground')).toBeDefined();
        });
    });

    test('branchée sans charger : le fond est fixe', async () => {
        const { getByTestId, queryAllByTestId } = renderWithBattery({ ...mockJSONBatteryStatus, plugStatus: 1, chargingStatus: 0.3 });
        await waitFor(() => {
            expect(getByTestId('chargeTimeIfCharging')).toBeDefined();
        });
        expect(queryAllByTestId('chargingBackground')).toHaveLength(0);
    });

    test('débranchée : le fond est fixe', async () => {
        const { getByTestId, queryAllByTestId } = renderWithBattery({ ...mockJSONBatteryStatus, plugStatus: 0, chargingStatus: 0 });
        await waitFor(() => {
            expect(getByTestId('batteryPercentage').props.children).toBe(56);
        });
        expect(queryAllByTestId('chargingBackground')).toHaveLength(0);
    });

    test('batterie pleine : le fond est fixe', async () => {
        const { getByTestId, queryAllByTestId } = renderWithBattery({ ...mockJSONBatteryStatus, batteryLevel: 100, plugStatus: 1, chargingStatus: 1.0 });
        await waitFor(() => {
            expect(getByTestId('batteryPercentage').props.children).toBe(100);
        });
        expect(queryAllByTestId('chargingBackground')).toHaveLength(0);
    });
});

describe('limite de charge lue dans la voiture', () => {
    const carType = (modelName: string) => ({
        brand: { name: 'RENAULT', display_name: 'Renault' },
        model: { name: modelName, display_name: modelName, engine_type: '' },
        battery: { size: 60, max_ac_power: 7, max_dc_power: -1 },
        chargingLimit: 80
    });
    const batteryPlugged = (batteryLevel: number) => ({ ...mockJSONBatteryStatus, batteryLevel, plugStatus: 1, chargingStatus: 1.0 });

    const loadCar = (batteryLevel: number) => {
        mockGetBatteryStatus.mockResolvedValueOnce({ hasError: false, apiData: batteryPlugged(batteryLevel) });
        mockGetCockpitStatus.mockResolvedValueOnce({ hasError: false, apiData: mockJSONCockpit });
        mockGetLocationStatus.mockResolvedValueOnce({ hasError: true });
        mockGetChargeSettings.mockResolvedValueOnce({ hasError: true });
    };

    test('modèle hors liste : la barre de limite est affichée avec la limite de la voiture', async () => {
        await AsyncStorage.setItem('vin1/carType', JSON.stringify(carType('zoe_e_tech')));
        mockGetSocLevels.mockResolvedValueOnce({ status: 'ok', socTarget: 85 });
        const { getByTestId } = render(<App />);
        loadCar(50);

        await waitFor(() => {
            expect(getByTestId('chargingLimitBar').props.style.width).toBe('85%');
        });
        expect(mockGetSocLevels).toHaveBeenCalledWith('vin1');
        expect(JSON.parse((await AsyncStorage.getItem('vin1/carChargingLimit'))!)).toEqual({ socTarget: 85 });
    });

    test('la limite de la voiture remplace celle saisie dans les calculs', async () => {
        await AsyncStorage.setItem('vin1/carType', JSON.stringify(carType('megane_e_tech')));
        // batterie (70) au-dessus de la limite de la voiture (60), mais sous celle saisie (80) : puissance négative
        mockGetSocLevels.mockResolvedValueOnce({ status: 'ok', socTarget: 60 });
        const { getByTestId } = render(<App />);
        loadCar(70);

        await waitFor(() => {
            expect(getByTestId('chargingLimitBar').props.style.width).toBe('60%');
            expect(getByTestId('negativeChargingPowerPopup')).toBeDefined();
        });
    });

    test('échec temporaire : la dernière limite connue est gardée', async () => {
        await AsyncStorage.setItem('vin1/carType', JSON.stringify(carType('zoe_e_tech')));
        await AsyncStorage.setItem('vin1/carChargingLimit', JSON.stringify({ socTarget: 75 }));
        mockGetSocLevels.mockResolvedValueOnce({ status: 'unavailable' });
        const { getByTestId } = render(<App />);
        loadCar(50);

        await waitFor(() => {
            expect(mockGetSocLevels).toHaveBeenCalled();
            expect(getByTestId('chargingLimitBar').props.style.width).toBe('75%');
        });
    });

    test('voiture non compatible : retour à la limite saisie', async () => {
        await AsyncStorage.setItem('vin1/carType', JSON.stringify(carType('megane_e_tech')));
        await AsyncStorage.setItem('vin1/carChargingLimit', JSON.stringify({ socTarget: 75 }));
        mockGetSocLevels.mockResolvedValueOnce({ status: 'unsupported' });
        const { getByTestId } = render(<App />);
        loadCar(50);

        await waitFor(async () => {
            expect(getByTestId('chargingLimitBar').props.style.width).toBe('80%');
            expect(await AsyncStorage.getItem('vin1/carChargingLimit')).toBeNull();
        });
    });
});

describe('should display next charge with scheduled offset from app preferences', () => {

    test('should display next charge for scheduled charge with one schedule', async () => {
        const mockScheduledCharge = require('./mocks/mockRenaultChargeSettings/mockRenaultChargeSettingsSchedulded.json');
        const { getByTestId } = render(<App />);
        mockGetBatteryStatus.mockResolvedValueOnce({
            hasError: false,
            apiData: mockJSONBatteryStatus
        });
        mockGetCockpitStatus.mockResolvedValueOnce({
            hasError: false,
            apiData: mockJSONCockpit
        });
        mockGetLocationStatus.mockResolvedValueOnce({
            hasError: true,
        });
        mockGetChargeSettings.mockResolvedValueOnce({
            hasError: false,
            apiData: mockScheduledCharge
        });
        await waitFor(() => {
            expect(getByTestId('batteryCard')).toBeDefined();
            // check the battery level
            expect(getByTestId('batteryPercentage').props.children).toBe(56); // 56% soc

            const nextChargeDate = getByTestId('nextChargeDate');
            const oracleTime = new Date();
            oracleTime.setHours(22);
            oracleTime.setMinutes(53);
            const strTime = oracleTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const expectedNextCharge = "dimanche à " + strTime;
            expect(nextChargeDate.props.children).toBe(expectedNextCharge);
        });

        // open the settings row
        await selectTab('settings');
        await waitFor(() => {
            expect(getByTestId('settingsView')).toBeDefined();
        });

        // open the modal for timezime
        // make sure the access time button is displayed
        const accessTime = getByTestId('testSettingRowaccess-time');
        await fireEventAsync.press(accessTime);

        // set the timezone to +2
        const timezone = getByTestId('timezoneOffsetButton' + 2);
        await fireEventAsync.press(timezone);

        // go back to car view
        await selectTab('cars');
        await waitFor(async () => {
            expect(getByTestId('batteryCard')).toBeDefined();
            // check the battery level
            expect(getByTestId('batteryPercentage').props.children).toBe(56); // 56% soc

            const nextChargeDate = getByTestId('nextChargeDate');
            const oracleTime = new Date();
            oracleTime.setHours(0);
            oracleTime.setMinutes(53); // two more hours
            const strTime = oracleTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const expectedNextCharge = "lundi à " + strTime;
            expect(nextChargeDate.props.children).toBe(expectedNextCharge);
        });
    });
});