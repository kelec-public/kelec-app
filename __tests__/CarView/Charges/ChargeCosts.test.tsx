import AsyncStorage from "@react-native-async-storage/async-storage";
import App from "../../../App";
import RenaultCar from "../../../src/lib/clients/cars/renaultCar";
import Account, { CarMaker } from "../../../src/lib/clients/accounts/account";
import { act, render, waitFor, screen, userEvent } from "@testing-library/react-native";
import React from "react";
import UserAccount from "../../../src/lib/clients/accounts/userAccount";
import { Alert } from "react-native";
import { formatPrice, TariffRepository } from "../../../src/packages/kelec-charge-cost";
import { isTabBarHidden } from "../../../testUtils/tabs";
import LanguageHandler from "../../../src/lib/model/localization/languageHandler";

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

test('should display the cost of the charges with the home tariff', async () => {
    await AsyncStorage.setItem('electricityTariffs', JSON.stringify({
        currency: 'EUR',
        tariffs: [{ id: 'flat', validFrom: null, kind: 'flat', pricePerKwh: 0.2 }],
    }));
    const user = userEvent.setup();
    await openHistory(user);

    // décembre 2023 (déplié) : 50 kWh puis 32,25 kWh à 0,20 €/kWh
    await waitFor(() => expect(screen.getAllByTestId('chargeCostText')).toHaveLength(2));
    const costs = screen.getAllByTestId('chargeCostText').map(text => text.props.children);
    expect(costs).toEqual([formatPrice(6.45, 'EUR'), formatPrice(10, 'EUR')]);
    const monthCosts = screen.getAllByTestId('chargeIndexCost').map(text => text.props.children[1]);
    expect(monthCosts).toEqual([formatPrice(16.45, 'EUR'), formatPrice(4.64, 'EUR')]);
    expect(screen.queryByTestId('setTariffBanner')).toBeNull();

    // tarifs supprimés depuis l'onglet Réglages : l'historique, resté ouvert dans l'onglet Voitures, ne reprend pas le focus
    const { profiles } = await TariffRepository.get('vin1');
    await act(() => TariffRepository.save('vin1', { currency: 'EUR', profiles: profiles.map(profile => ({ ...profile, tariffs: [] })) }));
    await waitFor(() => expect(screen.queryAllByTestId('chargeCostText')).toHaveLength(0));
    expect(screen.getByTestId('setTariffBanner')).toBeDefined();
});

test('charging losses entered on the tariffs page are added to the cost of the charges', async () => {
    await AsyncStorage.setItem('electricityTariffs', JSON.stringify({
        currency: 'EUR',
        tariffs: [{ id: 'flat', validFrom: null, kind: 'flat', pricePerKwh: 0.2 }],
    }));
    const user = userEvent.setup();
    await openHistory(user);
    await waitFor(() => expect(screen.getAllByTestId('chargeCostText')).toHaveLength(2));

    await user.press(screen.getByTestId('openModal'));
    await user.press(await screen.findByTestId('tariffButton'));
    await screen.findByTestId('tariffListView');
    // enregistré à chaque saisie valide ; une saisie invalide est signalée et garde la dernière valeur valide
    await user.type(screen.getByTestId('chargingLossInput'), '200');
    expect(screen.getByTestId('chargingLossHint').props.children).toBe(new LanguageHandler().getTranslation('invalidChargingLoss'));
    expect(await AsyncStorage.getItem('vin1/chargingLoss')).toBe('20');
    await user.clear(screen.getByTestId('chargingLossInput'));
    expect(await AsyncStorage.getItem('vin1/chargingLoss')).toBeNull();
    await user.type(screen.getByTestId('chargingLossInput'), '20');
    expect(screen.getByTestId('chargingLossHint').props.children).toBe(new LanguageHandler().getTranslation('chargingLossDescription'));
    await waitFor(async () => expect(await AsyncStorage.getItem('vin1/chargingLoss')).toBe('20'));
    await user.press(screen.getByTestId('tariffListBackButton'));

    // 0,20 €/kWh + 20 % : 32,25 kWh puis 50 kWh
    await waitFor(() => expect(screen.getAllByTestId('chargeCostText').map(text => text.props.children))
        .toEqual([formatPrice(7.74, 'EUR'), formatPrice(12, 'EUR')]));
});

test('without tariff: no cost, and an invitation to set one', async () => {
    const user = userEvent.setup();
    await openHistory(user);

    await screen.findByTestId('setTariffBanner');
    expect(screen.queryAllByTestId('chargeCostText')).toHaveLength(0);
    expect(screen.queryAllByTestId('chargeIndexCost')).toHaveLength(0);

    // la bannière ouvre les tarifs ; au retour, les coûts sont affichés
    await user.press(screen.getByTestId('setTariffBanner'));
    await screen.findByTestId('tariffListView');
    expect(isTabBarHidden()).toBe(false);
    await user.press(screen.getByTestId('addFirstTariffButton'));
    await screen.findByTestId('tariffEditorView');
    await user.type(screen.getByTestId('priceInputpricePerKwh'), '0,2');
    await user.press(screen.getByTestId('saveTariffButton'));
    await screen.findByTestId('tariffRow0');
    await user.press(screen.getByTestId('tariffListBackButton'));

    await waitFor(() => expect(screen.getAllByTestId('chargeCostText')).toHaveLength(2));
    expect(screen.queryByTestId('setTariffBanner')).toBeNull();
});

test('the options sheet opens the tariffs', async () => {
    const user = userEvent.setup();
    await openHistory(user);

    await user.press(screen.getByTestId('openModal'));
    await user.press(await screen.findByTestId('tariffButton'));
    await screen.findByTestId('tariffListView');
});

test('should override the cost of a charge by hand, then go back to the tariff', async () => {
    await AsyncStorage.setItem('electricityTariffs', JSON.stringify({
        currency: 'EUR',
        tariffs: [{ id: 'flat', validFrom: null, kind: 'flat', pricePerKwh: 0.2 }],
    }));
    const user = userEvent.setup();
    await openHistory(user);
    await waitFor(() => expect(screen.getAllByTestId('chargeCostText')).toHaveLength(2));
    expect(screen.queryAllByTestId('manualCostIcon')).toHaveLength(0);

    // 1re charge affichée : 23 décembre 2023, 32,25 kWh (6,45 € au tarif) ; toute la carte ouvre son détail
    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    await screen.findByTestId('chargeDetailView');
    expect(screen.getByTestId('chargeDetailEnergy').props.children).toBe('32.25 kWh');
    expect(screen.getByTestId('tariffCostText').props.children).toBe(formatPrice(6.45, 'EUR'));
    expect(screen.getByTestId('chargeDetailCost').props.children).toBe(formatPrice(6.45, 'EUR'));
    expect(screen.getByTestId('tariffPartflat').props.children).toBe(formatPrice(6.45, 'EUR'));
    // rien à enregistrer tant que rien n'a changé
    expect(screen.queryByTestId('saveChargeCostButton')).toBeNull();

    // prix payé, montant vide : refusé
    await user.press(screen.getByTestId('priceSourcemanual'));
    await user.press(screen.getByTestId('saveChargeCostButton'));
    expect(Alert.alert).toHaveBeenCalledWith('Erreur', expect.any(String));

    await user.type(screen.getByTestId('chargeCostInput'), '3,5');
    expect(screen.getByTestId('chargeDetailCost').props.children).toBe(formatPrice(3.5, 'EUR'));
    expect(screen.getByTestId('chargeCostDifference').props.children).toContain(formatPrice(-2.95, 'EUR'));
    await user.press(screen.getByTestId('saveChargeCostButton'));

    // enregistré : on reste sur le détail, le bouton disparaît
    await waitFor(() => expect(screen.queryByTestId('saveChargeCostButton')).toBeNull());
    expect(screen.getByTestId('savedManualCostText').props.children).toBe(formatPrice(3.5, 'EUR'));
    expect(JSON.parse(await AsyncStorage.getItem('vin1/chargeCostOverrides') ?? 'null')).toEqual([
        { chargeStartDate: '2023-12-23T14:59:12.000Z', amount: 3.5 },
    ]);

    await user.press(screen.getByTestId('chargeDetailBackButton'));
    await waitFor(() => expect(screen.queryByTestId('chargeDetailView')).toBeNull());
    const costs = screen.getAllByTestId('chargeCostText').map(text => text.props.children);
    expect(costs).toEqual([formatPrice(3.5, 'EUR'), formatPrice(10, 'EUR')]);
    expect(screen.getAllByTestId('manualCostIcon')).toHaveLength(1);
    expect(screen.getAllByTestId('chargeIndexCost')[0].props.children[1]).toBe(formatPrice(13.5, 'EUR'));

    // retour au tarif
    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    await screen.findByTestId('chargeDetailView');
    expect(screen.getByTestId('chargeCostInput').props.value).toBe('3.5');
    await user.press(screen.getByTestId('priceSourcehomeTariff'));
    await user.press(screen.getByTestId('saveChargeCostButton'));
    await waitFor(() => expect(screen.queryByTestId('saveChargeCostButton')).toBeNull());
    expect(JSON.parse(await AsyncStorage.getItem('vin1/chargeCostOverrides') ?? 'null')).toEqual([]);

    await user.press(screen.getByTestId('chargeDetailBackButton'));
    await waitFor(() => expect(screen.queryByTestId('chargeDetailView')).toBeNull());
    expect(screen.getAllByTestId('chargeCostText')[0].props.children).toBe(formatPrice(6.45, 'EUR'));
    expect(screen.queryAllByTestId('manualCostIcon')).toHaveLength(0);
});

test('the price paid can be entered per kWh: the total is saved', async () => {
    await AsyncStorage.setItem('electricityTariffs', JSON.stringify({
        currency: 'EUR',
        tariffs: [{ id: 'flat', validFrom: null, kind: 'flat', pricePerKwh: 0.2 }],
    }));
    const user = userEvent.setup();
    await openHistory(user);
    await waitFor(() => expect(screen.getAllByTestId('chargeCostText')).toHaveLength(2));

    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    await screen.findByTestId('chargeDetailView');
    await user.press(screen.getByTestId('priceSourcemanual'));
    await user.press(screen.getByTestId('manualPriceUnitperKwh'));
    // 32,25 kWh à 0,40 €/kWh
    await user.type(screen.getByTestId('chargeCostInput'), '0,4');
    expect(screen.getByTestId('chargeCostConversion').props.children).toBe(`= ${formatPrice(12.9, 'EUR')}`);
    await user.press(screen.getByTestId('saveChargeCostButton'));

    await waitFor(() => expect(screen.queryByTestId('saveChargeCostButton')).toBeNull());
    const [override] = JSON.parse(await AsyncStorage.getItem('vin1/chargeCostOverrides') ?? '[]');
    expect(override.amount).toBeCloseTo(12.9);

    // retour au montant total : la saisie est convertie
    await user.press(screen.getByTestId('manualPriceUnittotal'));
    expect(screen.getByTestId('chargeCostInput').props.value).toBe('12.9');
    expect(screen.queryByTestId('saveChargeCostButton')).toBeNull();
});

test('without tariff, a charge still opens its detail, which leads to the tariffs', async () => {
    const user = userEvent.setup();
    await openHistory(user);

    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    await screen.findByTestId('chargeDetailView');
    expect(screen.getByTestId('chargeDetailCost').props.children).toBe('—');
    expect(screen.queryByTestId('tariffCostText')).toBeNull();

    await user.press(screen.getByTestId('chargeDetailSetTariff'));
    await screen.findByTestId('tariffListView');
});

test('a charge switches from one charging profile to another: outside, at a variable price, then back home', async () => {
    await AsyncStorage.setItem('electricityTariffs', JSON.stringify({
        currency: 'EUR',
        tariffs: [{ id: 'flat', validFrom: null, kind: 'flat', pricePerKwh: 0.2 }],
    }));
    const user = userEvent.setup();
    await openHistory(user);
    await waitFor(() => expect(screen.getAllByTestId('chargeCostText')).toHaveLength(2));

    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    await screen.findByTestId('chargeDetailView');
    // profils de départ : domicile (par défaut, avec le tarif) et extérieur (prix variable)
    expect(screen.getByTestId('chargeProfilehome').props.accessibilityState).toEqual({ selected: true });

    await user.press(screen.getByTestId('chargeProfileoutside'));
    expect(screen.getByTestId('variablePriceEditor')).toBeDefined();
    expect(screen.queryByTestId('priceSourcehomeTariff')).toBeNull();
    expect(screen.getByTestId('chargeDetailCost').props.children).toBe('—');
    await user.type(screen.getByTestId('chargeCostInput'), '5');
    expect(screen.getByTestId('chargeDetailCost').props.children).toBe(formatPrice(5, 'EUR'));
    await user.press(screen.getByTestId('saveChargeCostButton'));

    await waitFor(() => expect(screen.queryByTestId('saveChargeCostButton')).toBeNull());
    expect(JSON.parse(await AsyncStorage.getItem('vin1/chargeProfileAssignments') ?? 'null')).toEqual([
        { chargeStartDate: '2023-12-23T14:59:12.000Z', profileId: 'outside' },
    ]);
    expect(JSON.parse(await AsyncStorage.getItem('vin1/chargeCostOverrides') ?? 'null')).toEqual([
        { chargeStartDate: '2023-12-23T14:59:12.000Z', amount: 5 },
    ]);

    await user.press(screen.getByTestId('chargeDetailBackButton'));
    await waitFor(() => expect(screen.queryByTestId('chargeDetailView')).toBeNull());
    expect(screen.getAllByTestId('chargeCostText').map(text => text.props.children)).toEqual([formatPrice(5, 'EUR'), formatPrice(10, 'EUR')]);

    // retour au domicile : de nouveau au tarif, sans prix saisi
    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    await screen.findByTestId('chargeDetailView');
    expect(screen.getByTestId('chargeProfileoutside').props.accessibilityState).toEqual({ selected: true });
    await user.press(screen.getByTestId('chargeProfilehome'));
    expect(screen.getByTestId('chargeDetailCost').props.children).toBe(formatPrice(6.45, 'EUR'));
    await user.press(screen.getByTestId('saveChargeCostButton'));
    await waitFor(() => expect(screen.queryByTestId('saveChargeCostButton')).toBeNull());
    expect(JSON.parse(await AsyncStorage.getItem('vin1/chargeProfileAssignments') ?? 'null')).toEqual([
        { chargeStartDate: '2023-12-23T14:59:12.000Z', profileId: 'home' },
    ]);
    expect(JSON.parse(await AsyncStorage.getItem('vin1/chargeCostOverrides') ?? 'null')).toEqual([]);
});

test('a variable-price profile can be chosen without a price, which is entered later', async () => {
    await AsyncStorage.setItem('electricityTariffs', JSON.stringify({
        currency: 'EUR',
        tariffs: [{ id: 'flat', validFrom: null, kind: 'flat', pricePerKwh: 0.2 }],
    }));
    const user = userEvent.setup();
    await openHistory(user);
    await waitFor(() => expect(screen.getAllByTestId('chargeCostText')).toHaveLength(2));

    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    await screen.findByTestId('chargeDetailView');
    await user.press(screen.getByTestId('chargeProfileoutside'));
    await user.press(screen.getByTestId('saveChargeCostButton'));
    await waitFor(() => expect(screen.queryByTestId('saveChargeCostButton')).toBeNull());

    await user.press(screen.getByTestId('chargeDetailBackButton'));
    await waitFor(() => expect(screen.queryByTestId('chargeDetailView')).toBeNull());
    // pas de prix pour cette charge
    expect(screen.getAllByTestId('chargeCostText').map(text => text.props.children)).toEqual([formatPrice(10, 'EUR')]);
});

test('a new charging profile is created with its name, icon and own tariff', async () => {
    const user = userEvent.setup();
    await openHistory(user);
    await user.press(screen.getByTestId('openModal'));
    await user.press(await screen.findByTestId('tariffButton'));
    await screen.findByTestId('tariffListView');

    await user.press(screen.getByTestId('addChargeProfileButton'));
    await screen.findByTestId('chargeProfileEditorView');
    // nom obligatoire
    await user.press(screen.getByTestId('saveChargeProfileButton'));
    expect(Alert.alert).toHaveBeenCalledWith('Erreur', expect.any(String));
    await user.type(screen.getByTestId('chargeProfileNameInput'), 'Travail');
    await user.press(screen.getByTestId('chargeProfileIconwork'));
    await user.press(screen.getByTestId('saveChargeProfileButton'));

    // retour aux tarifs, sur le nouveau profil, encore sans tarif
    await waitFor(() => expect(screen.queryByTestId('chargeProfileEditorView')).toBeNull());
    expect(screen.getByTestId('chargeProfileName').props.children).toBe('Travail');
    await user.press(screen.getByTestId('addFirstTariffButton'));
    await screen.findByTestId('tariffEditorView');
    await user.type(screen.getByTestId('priceInputpricePerKwh'), '0,1');
    await user.press(screen.getByTestId('saveTariffButton'));
    await waitFor(() => expect(screen.getByTestId('tariffRow0')).toBeDefined());

    const profiles = JSON.parse(await AsyncStorage.getItem('vin1/chargeProfiles') ?? 'null');
    expect(profiles).toEqual([
        { id: 'home', icon: 'house' },
        { id: 'outside', icon: 'ev-station', variablePrice: true },
        { id: expect.any(String), name: 'Travail', icon: 'work' },
    ]);
    // le tarif est rangé avec son profil ; le domicile n'a toujours pas de tarif
    expect(JSON.parse(await AsyncStorage.getItem('vin1/electricityTariffs') ?? 'null')).toMatchObject([
        { validFrom: null, kind: 'flat', pricePerKwh: 0.1, profileId: profiles[2].id },
    ]);
    await user.press(screen.getByTestId('chargeProfilehome'));
    expect(screen.getByTestId('noTariff')).toBeDefined();
});

test('deleting a profile tells how many charges go back to the default profile, and moves them there', async () => {
    await AsyncStorage.setItem('electricityTariffsPerVehicle', 'true');
    await AsyncStorage.setItem('vin1/electricityTariffs', JSON.stringify([
        { id: 'flat', validFrom: null, kind: 'flat', pricePerKwh: 0.2 },
        { id: 'workFlat', validFrom: null, kind: 'flat', pricePerKwh: 0.12, profileId: 'work' },
    ]));
    await AsyncStorage.setItem('vin1/chargeProfiles', JSON.stringify([
        { id: 'home', icon: 'house' },
        { id: 'work', name: 'Travail', icon: 'work' },
    ]));
    await AsyncStorage.setItem('vin1/chargeProfileAssignments', JSON.stringify([
        { chargeStartDate: '2023-12-23T14:59:12.000Z', profileId: 'work' },
    ]));
    const alert = jest.mocked(Alert.alert);
    alert.mockClear();
    const user = userEvent.setup();
    await openHistory(user);
    // 32,25 kWh au tarif du travail (0,12 €/kWh)
    await waitFor(() => expect(screen.getAllByTestId('chargeCostText').map(text => text.props.children))
        .toEqual([formatPrice(3.87, 'EUR'), formatPrice(10, 'EUR')]));

    await user.press(screen.getByTestId('openModal'));
    await user.press(await screen.findByTestId('tariffButton'));
    await screen.findByTestId('tariffListView');
    await user.press(screen.getByTestId('chargeProfilework'));
    await user.press(screen.getByTestId('editChargeProfileButton'));
    await screen.findByTestId('chargeProfileEditorView');
    await user.press(screen.getByTestId('deleteChargeProfileButton'));

    // le message dit combien de charges passent au profil par défaut
    const t = (key: string) => new LanguageHandler().getTranslation(key);
    await waitFor(() => expect(alert).toHaveBeenCalledWith(
        t('deleteChargeProfile'),
        t('deleteChargeProfileWithChargesMessage').replace('{count}', '1').replace('{profile}', t('chargeProfileHome')),
        expect.any(Array),
    ));
    const buttons = alert.mock.calls[alert.mock.calls.length - 1][2] ?? [];
    await act(async () => { await buttons.find(button => button.style === 'destructive')?.onPress?.(); });

    await waitFor(() => expect(screen.queryByTestId('chargeProfileEditorView')).toBeNull());
    expect(JSON.parse(await AsyncStorage.getItem('vin1/chargeProfileAssignments') ?? 'null')).toEqual([
        { chargeStartDate: '2023-12-23T14:59:12.000Z', profileId: 'home' },
    ]);
    expect(JSON.parse(await AsyncStorage.getItem('vin1/chargeProfiles') ?? 'null')).toEqual([{ id: 'home', icon: 'house' }]);
    expect(JSON.parse(await AsyncStorage.getItem('vin1/electricityTariffs') ?? 'null')).toEqual([
        { id: 'flat', validFrom: null, kind: 'flat', pricePerKwh: 0.2 },
    ]);

    // la charge est maintenant au tarif du domicile
    await user.press(screen.getByTestId('tariffListBackButton'));
    await waitFor(() => expect(screen.getAllByTestId('chargeCostText').map(text => text.props.children))
        .toEqual([formatPrice(6.45, 'EUR'), formatPrice(10, 'EUR')]));
});

test('deleting a profile without charges only warns about its tariffs; the default profile cannot be deleted', async () => {
    await AsyncStorage.setItem('vin1/chargeProfiles', JSON.stringify([
        { id: 'home', icon: 'house' },
        { id: 'work', name: 'Travail', icon: 'work' },
    ]));
    const alert = jest.mocked(Alert.alert);
    alert.mockClear();
    const user = userEvent.setup();
    await openHistory(user);
    await user.press(screen.getByTestId('openModal'));
    await user.press(await screen.findByTestId('tariffButton'));
    await screen.findByTestId('tariffListView');

    await user.press(screen.getByTestId('editChargeProfileButton'));
    await screen.findByTestId('chargeProfileEditorView');
    expect(screen.queryByTestId('deleteChargeProfileButton')).toBeNull();
    await user.press(screen.getByTestId('chargeProfileBackButton'));
    await waitFor(() => expect(screen.queryByTestId('chargeProfileEditorView')).toBeNull());

    await user.press(screen.getByTestId('chargeProfilework'));
    await user.press(screen.getByTestId('editChargeProfileButton'));
    await screen.findByTestId('chargeProfileEditorView');
    await user.press(screen.getByTestId('deleteChargeProfileButton'));
    const t = (key: string) => new LanguageHandler().getTranslation(key);
    await waitFor(() => expect(alert).toHaveBeenCalledWith(t('deleteChargeProfile'), t('deleteChargeProfileMessage'), expect.any(Array)));
});

test('charge detail and total use the super off-peak rate during overlapping hours', async () => {
    await AsyncStorage.setItem('vin1/electricityTariffs', JSON.stringify([{
        id: 'home', validFrom: null, kind: 'peakOffPeak', peakPrice: 0.3, offPeakPrice: 0.2,
        offPeakSlots: [{ start: '14:00', end: '06:00' }],
        superOffPeak: { price: 0.12, slots: [{ start: '15:00', end: '02:00', days: [6] }] },
    }]));
    const user = userEvent.setup();
    await openHistory(user);
    // Le samedi 23 décembre, les 32,25 kWh sont entièrement en HSC. Le vendredi reste en HC.
    await waitFor(() => expect(screen.getAllByTestId('chargeCostText').map(text => text.props.children))
        .toEqual([formatPrice(3.87, 'EUR'), formatPrice(10, 'EUR')]));
    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    expect((await screen.findByTestId('tariffPartsuperOffPeak')).props.children).toBe(formatPrice(3.87, 'EUR'));
    expect(screen.queryByTestId('tariffPartoffPeak')).toBeNull();
});
