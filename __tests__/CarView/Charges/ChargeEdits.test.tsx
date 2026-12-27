import AsyncStorage from "@react-native-async-storage/async-storage";
import App from "../../../App";
import RenaultCar from "../../../src/lib/clients/cars/renaultCar";
import Account, { CarMaker } from "../../../src/lib/clients/accounts/account";
import { act, render, waitFor, screen, userEvent, within } from "@testing-library/react-native";
import React from "react";
import UserAccount from "../../../src/lib/clients/accounts/userAccount";
import { Alert } from "react-native";
import ChargesRepository from "../../../src/packages/kelec-charge-history/services/chargesRepository";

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
beforeEach(() => jest.mocked(Alert.alert).mockClear());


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


/** 1re charge affichée : 23 décembre 2023, 44 % → 100 %, 32,25 kWh. */
const openFirstChargeEditor = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    await screen.findByTestId('chargeDetailView');
    await user.press(screen.getByTestId('editChargeButton'));
    await screen.findByTestId('chargeEditView');
};

const retype = async (user: ReturnType<typeof userEvent.setup>, testID: string, text: string) => {
    await user.clear(screen.getByTestId(testID));
    await user.type(screen.getByTestId(testID), text);
};

test('corrige une charge à la main, à part des données de la voiture, puis revient à ces données', async () => {
    const user = userEvent.setup();
    await openHistory(user);
    await openFirstChargeEditor(user);

    // le début identifie la charge : il n'est pas modifiable
    expect(screen.getByTestId('editStartdate')).toBeDisabled();
    expect(screen.getByTestId('editInputendLevel').props.value).toBe('100');

    await retype(user, 'editInputendLevel', '90');
    await retype(user, 'editInputenergy', '30');
    expect(screen.getByTestId('resetEditendLevelDot')).toBeTruthy();
    await user.press(screen.getByTestId('currentTypeDC'));
    await user.press(screen.getByTestId('saveChargeEditButton'));

    // retour au détail, avec les valeurs corrigées
    await waitFor(() => expect(screen.queryByTestId('chargeEditView')).toBeNull());
    expect(screen.getByTestId('chargeDetailLevels').props.children).toBe('44% → 90%');
    expect(screen.getByTestId('chargeDetailEnergy').props.children).toBe('30.00 kWh');
    expect(screen.getByTestId('chargeDetailEditedTag')).toBeTruthy();
    expect(within(screen.getByTestId('chargeDetailCurrentType')).getByText('DC')).toBeTruthy();

    // seuls les champs modifiés sont enregistrés, à part ; la charge stockée garde les valeurs de la voiture
    expect(JSON.parse(await AsyncStorage.getItem('vin1/chargeEdits') ?? 'null')).toEqual([
        { chargeStartDate: '2023-12-23T14:59:12.000Z', chargeEndBatteryLevel: 90, chargeEnergyRecovered: 30, currentType: 'DC' },
    ]);
    const stored = await ChargesRepository.getCharges('vin1');
    expect(stored?.find(charge => charge.chargeStartDate === '2023-12-23T14:59:12Z')?.chargeEndBatteryLevel).toBe(100);

    // l'historique affiche la charge corrigée
    await user.press(screen.getByTestId('chargeDetailBackButton'));
    await waitFor(() => expect(screen.queryByTestId('chargeDetailView')).toBeNull());
    expect(screen.getAllByTestId('endPercentage')[0].props.children).toEqual([90, '%']);
    expect(screen.getAllByTestId('editedChargeIcon')).toHaveLength(1);
    expect(screen.getAllByTestId('chargeCurrentType')[0].props.accessibilityLabel).toBe('DC');

    // retour aux données de la voiture
    await openFirstChargeEditor(user);
    expect(screen.getByTestId('editInputendLevel').props.value).toBe('90');
    await user.press(screen.getByTestId('resetChargeEditsButton'));
    await waitFor(() => expect(screen.queryByTestId('chargeEditView')).toBeNull());
    expect(screen.getByTestId('chargeDetailLevels').props.children).toBe('44% → 100%');
    expect(screen.queryByTestId('chargeDetailEditedTag')).toBeNull();
    expect(JSON.parse(await AsyncStorage.getItem('vin1/chargeEdits') ?? 'null')).toEqual([]);
});

test('refuse une valeur invalide, et annuler ne garde rien', async () => {
    const user = userEvent.setup();
    await openHistory(user);
    await openFirstChargeEditor(user);

    await retype(user, 'editInputstartLevel', '120');
    await user.press(screen.getByTestId('saveChargeEditButton'));
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('chargeEditView')).toBeTruthy();

    // annuler : le brouillon est abandonné
    await user.press(screen.getByTestId('cancelChargeEditButton'));
    expect(screen.queryByTestId('chargeEditView')).toBeNull();
    expect(screen.getByTestId('chargeDetailLevels').props.children).toBe('44% → 100%');
    expect(await AsyncStorage.getItem('vin1/chargeEdits')).toBeNull();
});

test("une valeur remise à celle de la voiture n'est pas enregistrée comme correction", async () => {
    const user = userEvent.setup();
    await openHistory(user);
    await openFirstChargeEditor(user);

    await retype(user, 'editInputenergy', '31');
    await user.press(screen.getByTestId('resetEditenergy'));
    expect(screen.getByTestId('editInputenergy').props.value).toBe('32.25');
    await user.press(screen.getByTestId('saveChargeEditButton'));

    await waitFor(() => expect(screen.queryByTestId('chargeEditView')).toBeNull());
    expect(JSON.parse(await AsyncStorage.getItem('vin1/chargeEdits') ?? 'null')).toEqual([]);
    expect(screen.queryByTestId('chargeDetailEditedTag')).toBeNull();
});

test('le mode disposition masque une carte, la remet, et garde la disposition pour toutes les charges', async () => {
    const user = userEvent.setup();
    await openHistory(user);
    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    await screen.findByTestId('chargeDetailView');
    expect(screen.getByTestId('detailCardpower')).toBeTruthy();

    await user.press(screen.getByTestId('arrangeDetailButton'));
    // rien à remettre tant qu'aucune carte n'est masquée
    expect(screen.getByTestId('addDetailCardButton')).toBeDisabled();
    await user.press(screen.getByTestId('hideDetailCardpower'));
    await user.press(screen.getByTestId('hideDetailCardprice'));
    expect(screen.queryByTestId('detailCardpower')).toBeNull();
    expect(screen.queryByTestId('chargePriceCard')).toBeNull();
    // rien n'est enregistré avant « Enregistrer »
    expect(await AsyncStorage.getItem('chargeDetailLayout')).toBeNull();

    // remettre le prix depuis la feuille « Ajouter une carte »
    await user.press(screen.getByTestId('addDetailCardButton'));
    // la feuille montre un aperçu de la vraie carte (caché au lecteur d'écran : la touche porte le nom de la carte)
    const pricePreview = await screen.findByTestId('showDetailCardprice');
    const hiddenToo = { includeHiddenElements: true };
    expect(within(pricePreview).getByTestId('chargePriceCard', hiddenToo)).toBeTruthy();
    expect(within(screen.getByTestId('showDetailCardpower')).getByTestId('chargeDetailPower', hiddenToo)).toBeTruthy();
    await user.press(pricePreview);
    expect(screen.getByTestId('chargePriceCard')).toBeTruthy();
    await user.press(screen.getByTestId('saveLayoutButton'));
    expect(screen.queryByTestId('hideDetailCardlevels')).toBeNull();
    expect(JSON.parse(await AsyncStorage.getItem('chargeDetailLayout') ?? 'null').hidden).toEqual(['power']);

    // une autre charge a la même disposition
    await user.press(screen.getByTestId('chargeDetailBackButton'));
    await waitFor(() => expect(screen.queryByTestId('chargeDetailView')).toBeNull());
    await user.press(screen.getAllByTestId('ChargeCard')[1]);
    await screen.findByTestId('chargeDetailView');
    expect(screen.queryByTestId('detailCardpower')).toBeNull();
    expect(screen.getByTestId('chargePriceCard')).toBeTruthy();

    // disposition par défaut
    await user.press(screen.getByTestId('arrangeDetailButton'));
    await user.press(screen.getByTestId('resetDetailLayoutButton'));
    expect(screen.getByTestId('detailCardpower')).toBeTruthy();
    await user.press(screen.getByTestId('saveLayoutButton'));
    expect(JSON.parse(await AsyncStorage.getItem('chargeDetailLayout') ?? 'null').hidden).toEqual([]);
});

test('« Disposition par défaut » est proposée quand des cartes ont été déplacées, même sans carte masquée', async () => {
    const moved = ['price', 'levels', 'duration', 'energy', 'power', 'v2gCharged', 'v2gDischarged', 'v2gBalance', 'mileage'];
    await AsyncStorage.setItem('chargeDetailLayout', JSON.stringify({ order: moved, hidden: [] }));
    const user = userEvent.setup();
    await openHistory(user);
    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    await screen.findByTestId('chargeDetailView');

    await user.press(screen.getByTestId('arrangeDetailButton'));
    expect(screen.getByTestId('addDetailCardButton')).toBeDisabled();
    await user.press(screen.getByTestId('resetDetailLayoutButton'));
    expect(screen.queryByTestId('resetDetailLayoutButton')).toBeNull();

    await user.press(screen.getByTestId('saveLayoutButton'));
    expect(JSON.parse(await AsyncStorage.getItem('chargeDetailLayout') ?? 'null').order[0]).toBe('levels');
});

test('quitter le mode disposition avec des changements demande quoi en faire', async () => {
    const user = userEvent.setup();
    await openHistory(user);
    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    await screen.findByTestId('chargeDetailView');
    const back = () => user.press(screen.getByTestId('chargeDetailBackButton'));

    // sans changement : le retour quitte le mode, pas le détail
    await user.press(screen.getByTestId('arrangeDetailButton'));
    await back();
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(screen.queryByTestId('saveLayoutButton')).toBeNull();
    expect(screen.getByTestId('chargeDetailView')).toBeTruthy();

    // « Quitter sans enregistrer » : la carte masquée revient
    await user.press(screen.getByTestId('arrangeDetailButton'));
    await user.press(screen.getByTestId('hideDetailCardpower'));
    await back();
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('saveLayoutButton')).toBeTruthy();
    await act(async () => jest.mocked(Alert.alert).mock.lastCall?.[2]?.[1].onPress?.());
    expect(screen.queryByTestId('saveLayoutButton')).toBeNull();
    expect(screen.getByTestId('detailCardpower')).toBeTruthy();
    expect(await AsyncStorage.getItem('chargeDetailLayout')).toBeNull();
});

test('toutes les cartes masquées : toucher le cadre ouvre directement la feuille « Ajouter une carte »', async () => {
    const all = ['levels', 'duration', 'energy', 'power', 'v2gCharged', 'v2gDischarged', 'v2gBalance', 'mileage', 'price'];
    await AsyncStorage.setItem('chargeDetailLayout', JSON.stringify({ order: all, hidden: all }));
    const user = userEvent.setup();
    await openHistory(user);
    await user.press(screen.getAllByTestId('ChargeCard')[0]);
    await user.press(await screen.findByTestId('emptyDetailGrid'));

    await user.press(await screen.findByTestId('showDetailCardlevels'));
    expect(screen.getByTestId('detailCardlevels')).toBeTruthy();
    expect(screen.getByTestId('saveLayoutButton')).toBeTruthy();
});
