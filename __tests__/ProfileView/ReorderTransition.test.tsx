import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image, StyleSheet } from "react-native";
import { act, fireEvent, render, screen, userEvent, waitFor } from "@testing-library/react-native";
import App from "../../App";
import CarModel from "../../src/lib/clients/cars/carModel";
import Account, { CarMaker } from "../../src/lib/clients/accounts/account";
import UserAccount from "../../src/lib/clients/accounts/userAccount";
import { buildUserAccount } from "../../src/packages/kelec-garage";
import * as sharedPlatformsData from '../../src/lib/storage/sharedPlatformsData';
import { hasTab, selectTab } from '../../testUtils/tabs';

// Les mesures à l'écran n'existent pas dans jest : on les simule pour faire voler les images
// entre la page compte et « Modifier l'ordre » (le reste du module est le vrai).
jest.mock('../../src/packages/kelec-profile/controllers/useCarFlight', () => ({
    ...jest.requireActual('../../src/packages/kelec-profile/controllers/useCarFlight'),
    measureInWindow: jest.fn(async () => ({ x: 20, y: 100, width: 200, height: 140 })),
}));

jest.mock('../../src/lib/clients/carMakers/renaultClient', () => {
    return jest.fn().mockImplementation(() => ({
        getVehicles: jest.fn().mockResolvedValue({ vehicles: [] }),
        getSocLevels: jest.fn().mockResolvedValue({ status: 'unavailable' }),
        getBatteryStatus: jest.fn().mockResolvedValue({ hasError: true }),
        getCockpit: jest.fn().mockResolvedValue({ hasError: true }),
        getLocation: jest.fn().mockResolvedValue({ hasError: true }),
        getChargesHistory: jest.fn().mockResolvedValue({ hasError: true }),
    }));
});

jest.useFakeTimers();
jest.spyOn(sharedPlatformsData, 'saveNativeAccount').mockImplementation(jest.fn());
jest.spyOn(Image, 'getSize').mockImplementation((_uri, success) => success(400, 200));

beforeEach(async () => {
    await AsyncStorage.clear();
    const car = (vin: string) => new Account('email', '', CarMaker.RENAULT, new CarModel(vin, `model ${vin}`, '', CarMaker.RENAULT));
    await AsyncStorage.setItem('account', JSON.stringify(new UserAccount([car('vin1'), car('vin2')])));
    await AsyncStorage.setItem('kelecNextGen', "true");
    await AsyncStorage.setItem('vin1/image', 'photo1');
    await AsyncStorage.setItem('vin2/image', 'photo2');
});

const savedVins = async () => {
    const user = JSON.parse(await AsyncStorage.getItem('account') ?? "");
    return (await buildUserAccount(user, async () => null)).user?.getCars().map(account => account.car?.getVin());
};

/** Ouvre « Modifier l'ordre » ; jest ne met rien en page : on signale la mise en page de la liste. */
const openReorder = async (UserEvent: ReturnType<typeof userEvent.setup>) => {
    render(<App />);
    await waitFor(() => expect(hasTab('account')).toBe(true));
    await selectTab('account');
    await waitFor(() => expect(screen.getByTestId('profileViewReorderButton')).toBeDefined());
    await UserEvent.press(screen.getByTestId('profileViewReorderButton'));
    await waitFor(() => expect(screen.getByTestId('reorderCarList')).toBeDefined());
    await act(async () => fireEvent(screen.getByTestId('reorderCarList'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 140 } } }));
};

const isHidden = (element: { props: { style: unknown } }) => StyleSheet.flatten(element.props.style as never)?.opacity === 0;

test('les images volent vers « Modifier l\'ordre » puis reviennent à leur nouvelle place', async () => {
    const UserEvent = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openReorder(UserEvent);

    // à l'arrivée : plus de copies volantes, les images des lignes sont affichées
    await waitFor(() => {
        expect(screen.queryAllByTestId('reorderCarImage').length).toBe(2);
        expect(screen.queryAllByTestId('reorderFlyingImage').length).toBe(0);
        expect(screen.queryAllByTestId('reorderCarImage').some(isHidden)).toBe(false);
    }, { timeout: 5000 });

    await UserEvent.press(screen.queryAllByTestId('moveTheCarDown')[0]);
    await UserEvent.press(screen.getByTestId('reorderConfirmButton'));

    // retour : la modale disparaît (au plus tard après l'attente des images de la page) et l'ordre est enregistré
    await waitFor(async () => {
        expect(screen.queryAllByTestId('reorderCarsModal').length).toBe(0);
        expect(await savedVins()).toEqual(['vin2', 'vin1']);
    }, { timeout: 5000 });
});

test('fermer sans confirmer renvoie les images à leur place d\'origine', async () => {
    const UserEvent = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openReorder(UserEvent);
    await waitFor(() => expect(screen.queryAllByTestId('reorderFlyingImage').length).toBe(0), { timeout: 5000 });

    await UserEvent.press(screen.queryAllByTestId('moveTheCarDown')[0]);
    await UserEvent.press(screen.getByTestId('reorderCloseButton'));

    await waitFor(() => expect(screen.queryAllByTestId('reorderCarsModal').length).toBe(0), { timeout: 5000 });
    expect(await savedVins()).toEqual(['vin1', 'vin2']);
});
