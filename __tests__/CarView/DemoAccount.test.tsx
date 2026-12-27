jest.unmock('../../src/lib/clients/kelec-api/kelecApiHandler');
import React from "react";
import { act, fireEventAsync, render, waitFor } from "@testing-library/react-native";
import App from "../../App";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as sharedPlatformsData from '../../src/lib/storage/sharedPlatformsData';
import { Alert } from "react-native";
import { DemoChargePause } from "../../src/lib/clients/accounts/demoCars";

jest.useFakeTimers();

beforeEach(async () => {
    jest.clearAllMocks();
    jest.clearAllTimers();
    await AsyncStorage.clear();
    DemoChargePause.reset();
});

jest.spyOn(Alert, 'alert').mockImplementation(() => { });

const mockSaveNativeAccount = jest.fn();
const mockSaveNativeImage = jest.fn();
jest.spyOn(sharedPlatformsData, 'saveNativeAccount').mockImplementation(mockSaveNativeAccount);
jest.spyOn(sharedPlatformsData, 'saveNativeImage').mockImplementation(mockSaveNativeImage);
let mockImageFetch = jest.fn()
jest.mock('../../src/lib/graphics/imageFetcher', () => {
    return jest.fn().mockImplementation(() => {
        return Promise.resolve(mockImageFetch());
    });
});


const mockBrands = jest.fn().mockResolvedValue([
    {
        "display_name": "RenaultBrandToAdd",
        "name": "renault",
    }
]);
const mockModels = jest.fn().mockResolvedValue([
    {
        "display_name": "ZOEModelToAdd",
        "name": "ZOE",
        "engine_type": "ELEC",
    }
]);
const mockBatteries = jest.fn().mockResolvedValue(
    [
        {
            "size": 60,
            "max_ac_power": 7.4,
            "max_dc_power": 130
        },
        {
            "size": 60,
            "max_ac_power": 22,
            "max_dc_power": -1 // -1 means that the car does not support DC charging
        }
    ]
);
jest.mock('../../src/lib/clients/kelec-api/kelecApiHandler', () => {
    return jest.fn().mockImplementation(() => {
        return {
            getBrands: jest.fn().mockResolvedValue(mockBrands()),
            getModels: jest.fn().mockResolvedValue(mockModels()),
            getBatteries: jest.fn().mockResolvedValue(mockBatteries()),
            getMessage: jest.fn().mockResolvedValue(null)
        }
    });
});



test('Should use the demo account', async () => {
    const { getByTestId, queryAllByTestId, getByText } = render(<App />);

    // choose any car maker
    await waitFor(() => {
        // wait for app to load
    });
    const renaultLogo = getByTestId('renaultLogo');
    await fireEventAsync.press(renaultLogo);
    const nextStepButton = getByTestId('nextStepButton');
    await fireEventAsync.press(nextStepButton);

    const emailInput = getByTestId('emailInput');
    const passwordInput = getByTestId('passwordInput');

    await fireEventAsync.changeText(emailInput, 'kelec-demo@gmail.com');
    await fireEventAsync.changeText(passwordInput, 'demo');

    const loginButton = getByTestId('loginButton');

    await fireEventAsync.press(loginButton);

    const carList = queryAllByTestId('carRowCard');
    expect(carList).toHaveLength(3);

    // select the first car

    await fireEventAsync.press(carList[0]);

    // add the selected car
    const addSelectedCarButton = getByTestId('addSelectedCarButton');
    await fireEventAsync.press(addSelectedCarButton);


    //open the brand dropdown

    const brandDropdown = getByTestId('brandDropdown');
    expect(brandDropdown).toBeTruthy();
    await fireEventAsync.press(brandDropdown);

    // select the brand
    const renaultTestItem = getByText('RenaultBrandToAdd');
    await waitFor(async () => expect(renaultTestItem).toBeTruthy());
    await fireEventAsync.press(renaultTestItem);
    await waitFor(async () => expect(getByTestId('modelDropdown')).toBeTruthy());

    //open the model dropdown
    const modelDropdown = getByTestId('modelDropdown');
    expect(modelDropdown).toBeTruthy();
    await fireEventAsync.press(modelDropdown);

    // select the model
    const zoeTestItem = getByText('ZOEModelToAdd');
    await waitFor(async () => expect(zoeTestItem).toBeTruthy());
    await fireEventAsync.press(zoeTestItem);
    await waitFor(async () => expect(getByTestId('batteryDropdown')).toBeTruthy());

    // open the battery dropdown
    const batteryDropdown = getByTestId('batteryDropdown');
    expect(batteryDropdown).toBeTruthy();
    await fireEventAsync.press(batteryDropdown);


    // select the battery
    const batteryTestItem = getByText('60 kWh / AC 7.4 kW / DC 130 kW');
    await waitFor(async () => expect(batteryTestItem).toBeTruthy());
    await fireEventAsync.press(batteryTestItem);

    // démo : la limite de charge est « lue dans la voiture » (80 %), le slider est bloqué même pour un modèle hors liste
    await waitFor(() => {
        expect(getByTestId('chargingLimitLocked')).toBeTruthy();
        expect(getByTestId('chargingLimitLockedValue').props.children[0]).toBe(80);
    });

    // add the car
    const confirmCarModelChoice = getByTestId('confirmCarModelChoice');
    expect(confirmCarModelChoice).toBeTruthy();
    await fireEventAsync.press(confirmCarModelChoice);
    await waitFor(async () => {
        const carsPageView = getByTestId('carsPageView');
        expect(carsPageView).toBeTruthy();
    });

    // check that the range is displayed
    const rangeText = getByTestId('summaryCardRange');
    expect(rangeText).toBeTruthy();
    expect(rangeText.props.children[0]).toBe(202);

    // la voiture est branchée : barre de limite de charge à 80 %
    await waitFor(() => {
        expect(getByTestId('chargingLimitBar').props.style.width).toBe('80%');
    });

    // try to launch HVAC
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
    expect(getByTestId('hvacRemainingTime')).toHaveTextContent('≈ 10 min');
    expect(getByTestId('animatedHvacIcon')).toBeTruthy();

    // pause / reprise de la charge (simulée) : la voiture classique est en charge, on propose la pause
    expect(getByTestId('chargeText').props.children).toBe('EN CHARGE');
    expect(getByText('Suspendre la charge')).toBeTruthy();
    await fireEventAsync.press(getByTestId('chargeControlButton'));
    expect(getByTestId('chargeControlDescription').props.children).toBe("La recharge de votre voiture s’arrêtera, mais elle restera branchée. Vous pourrez reprendre la recharge à tout moment.");
    await fireEventAsync.press(getByTestId('chargeControlConfirmButton'));

    // Pour la pause de charge, la carte ne change qu'au prochain rafraîchissement.
    await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledTimes(2);
        expect(Alert.alert).toHaveBeenLastCalledWith("Informations envoyées", "La demande de mise en pause a été envoyée à votre voiture. L’état de la recharge sera mis à jour dans quelques minutes si la voiture a reçu la commande.");
    });
    expect(DemoChargePause.isPaused('VF1AA')).toBe(true);
    expect(getByTestId('chargeText').props.children).toBe('EN CHARGE');
    // la feuille de confirmation se referme (animation) : seul le bouton de la carte reste
    await waitFor(() => expect(getByText('Suspendre la charge')).toBeTruthy());

    // au prochain rafraîchissement : branchée mais plus en charge, on propose la reprise
    await fireEventAsync.press(getByTestId('refreshButton'));
    await waitFor(() => {
        expect(getByText('Reprendre la charge')).toBeTruthy();
        expect(getByTestId('chargeText').props.children).toBe('NE CHARGE PAS');
    });

    await fireEventAsync.press(getByTestId('chargeControlButton'));
    expect(getByTestId('chargeControlDescription').props.children).toBe("Votre voiture recommencera à se recharger.");
    await fireEventAsync.press(getByTestId('chargeControlConfirmButton'));
    await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledTimes(3);
        expect(Alert.alert).toHaveBeenLastCalledWith("Informations envoyées", "La demande de reprise a été envoyée à votre voiture. L’état de charge sera mis à jour dans quelques minutes si la voiture a reçu la commande.");
    });
    expect(DemoChargePause.isPaused('VF1AA')).toBe(false);
    // la feuille de confirmation se referme (animation) : seul le bouton de la carte reste
    await waitFor(() => expect(getByText('Reprendre la charge')).toBeTruthy());

    await fireEventAsync.press(getByTestId('refreshButton'));
    await waitFor(() => {
        expect(getByText('Suspendre la charge')).toBeTruthy();
        expect(getByTestId('chargeText').props.children).toBe('EN CHARGE');
    });

    // Le rafraîchissement ne réinitialise pas le cycle. L'arrêt est immédiat.
    await fireEventAsync.press(getByTestId('HVACCardButton'));
    await fireEventAsync.press(getByTestId('stopButton'));
    expect(queryAllByTestId('hvacRemainingTime')).toHaveLength(0);
    expect(queryAllByTestId('hvacRunningOverlay')).toHaveLength(0);
    expect(await AsyncStorage.getItem('VF1AA/lastHvacLaunchAt')).toBeNull();
});

test('la démo reprend le cycle de climatisation et termine une relance après dix minutes', async () => {
    const car = { vin: 'VF1AA', carMaker: 'demo', model: 'Demo car', registrationNumber: 'AA001AA' };
    const account = { email: 'demo', carMaker: 'demo', car };
    await AsyncStorage.setItem('account', JSON.stringify({ cars: [account] }));
    await AsyncStorage.setItem('kelecNextGen', 'true');
    await AsyncStorage.setItem('VF1AA/lastHvacLaunchAt', String(Date.now() - 3 * 60_000));
    const { findByTestId, getByTestId, queryByTestId } = render(<App />);
    expect(await findByTestId('hvacRemainingTime')).toHaveTextContent('≈ 7 min');
    expect(getByTestId('hvacRunningOverlay')).toBeTruthy();
    await fireEventAsync.press(getByTestId('HVACCardButton'));
    await fireEventAsync.press(getByTestId('confirmButton'));
    expect(getByTestId('hvacRemainingTime')).toHaveTextContent('≈ 10 min');
    act(() => { jest.advanceTimersByTime(9 * 60_000); });
    expect(getByTestId('hvacRemainingTime')).toHaveTextContent('≈ 1 min');
    act(() => { jest.advanceTimersByTime(60_000); });
    expect(queryByTestId('hvacRemainingTime')).toBeNull();
    expect(queryByTestId('animatedHvacIcon')).toBeNull();
    expect(getByTestId('hvacIcon')).toBeTruthy();
    await fireEventAsync.press(getByTestId('HVACCardButton'));
    expect(queryByTestId('stopButton')).toBeNull();
});
