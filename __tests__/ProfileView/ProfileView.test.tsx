import AsyncStorage from "@react-native-async-storage/async-storage";
import CarModel from "../../src/lib/clients/cars/carModel";
import Account, { CarMaker } from "../../src/lib/clients/accounts/account";
import App from "../../App";
import { render, waitFor, screen, userEvent, act, within } from "@testing-library/react-native";
import { buildUserAccount } from "../../src/packages/kelec-garage";
import * as sharedPlatformsData from '../../src/lib/storage/sharedPlatformsData';
import UserAccount from "../../src/lib/clients/accounts/userAccount";
import { hasTab, selectTab } from '../../testUtils/tabs';
import { Alert, AlertButton } from "react-native";

type AlertSpyProps = jest.SpyInstance<
    void,
    [
        title: string,
        message: string,
        buttons: [
            {
                text: string
                style: AlertButton['style']
                onPress: (value?: string) => void
            },
            {
                text: string
                style: AlertButton['style']
                onPress: (value?: string) => void
            },
        ],
    ]
>
const AlertSpy = jest.spyOn(Alert, 'alert') as AlertSpyProps



jest.useFakeTimers();

const mockSaveNativeAccount = jest.fn();
jest.spyOn(sharedPlatformsData, 'saveNativeAccount').mockImplementation(mockSaveNativeAccount);

jest.mock('../../src/lib/clients/carMakers/renaultClient', () => {
    return jest.fn().mockImplementation(() => {
        return {
            getVehicles: jest.fn().mockResolvedValue({
                vehicles: []
            }),
            getBatteryStatus: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getCockpit: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getLocation: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getChargesHistory: jest.fn().mockResolvedValue({
                hasError: true
            })
        }
    });
});

beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    const car1: CarModel = new CarModel('vin1', 'model1', 'url.com', CarMaker.RENAULT, 'AA001AA', 'FR');
    const car2: CarModel = new CarModel('vin2', 'model2', 'url.com', CarMaker.HYUNDAI, 'BB001BB');
    await AsyncStorage.setItem('vin1/image', 'image1');
    const car3: CarModel = new CarModel('vin3', 'model3', 'url.com', CarMaker.DACIA);
    const account1: Account = new Account('email', '', CarMaker.RENAULT, car1);
    const account2: Account = new Account('email', '', CarMaker.RENAULT, car2);
    const account3: Account = new Account('email', '', CarMaker.RENAULT, car3);
    const userAccount: UserAccount = new UserAccount([account1, account2, account3]);
    await AsyncStorage.setItem('account', JSON.stringify(userAccount));
    await AsyncStorage.setItem('kelecNextGen', "true");
});


test('should render the profile view', async () => {
    const user = JSON.parse(await AsyncStorage.getItem('account') ?? "");
    const accountParsed = (await buildUserAccount(user, async () => null)).user;
    expect(accountParsed?.getCars().length).toBe(3);
    expect(accountParsed?.getCars()[0].car?.getVin()).toBe('vin1');
    expect(accountParsed?.getCars()[1].car?.getVin()).toBe('vin2');
    expect(accountParsed?.getCars()[2].car?.getVin()).toBe('vin3');

    // we should have 3 cars in order

    render(<App />);
    await waitFor(async () => {
        expect(hasTab('account')).toBe(true);
    });

    await selectTab('account');
    await waitFor(() => {
        expect(screen.getByTestId('profileView')).toBeDefined();
        const profileCarRowModel = screen.queryAllByTestId('profileCarRowModel');
        expect(profileCarRowModel.length).toBe(3);
        expect(profileCarRowModel[0].props.children).toBe('model1');
        expect(profileCarRowModel[1].props.children).toBe('model2');
        expect(profileCarRowModel[2].props.children).toBe('model3');

        const vinOrRegistrationCarRow = screen.queryAllByTestId('vinOrRegistrationCarRow');
        expect(vinOrRegistrationCarRow.length).toBe(3);
        expect(vinOrRegistrationCarRow[0].props.children).toBe('AA-001-AA');
        expect(vinOrRegistrationCarRow[1].props.children).toBe('BB001BB');
        expect(vinOrRegistrationCarRow[2].props.children).toBe('vin3');

    });
});

/** Ouvre l'onglet compte puis l'écran « Modifier l'ordre ». */
const openReorder = async (UserEvent: ReturnType<typeof userEvent.setup>) => {
    render(<App />);
    await waitFor(async () => {
        expect(hasTab('account')).toBe(true);
    });
    await selectTab('account');
    await waitFor(() => {
        expect(screen.getByTestId('profileView')).toBeDefined();
    });
    await UserEvent.press(screen.getByTestId('profileViewReorderButton'));
    await waitFor(() => {
        expect(screen.getByTestId('reorderCarsModal')).toBeDefined();
        expect(screen.queryAllByTestId('reorderCarRow').length).toBe(3);
    });
};

const savedVins = async () => {
    const user = JSON.parse(await AsyncStorage.getItem('account') ?? "");
    const accountParsed = (await buildUserAccount(user, async () => null)).user;
    return accountParsed?.getCars().map(account => account.car?.getVin());
};

const reorderModels = () => screen.queryAllByTestId('reorderCarModel').map(text => text.props.children);
const profileModels = () => screen.queryAllByTestId('profileCarRowModel').map(text => text.props.children);

test('should show the first car in large and the others in my vehicles', async () => {
    render(<App />);
    await waitFor(async () => {
        expect(hasTab('account')).toBe(true);
    });
    await selectTab('account');
    await waitFor(() => {
        const featured = screen.getByTestId('profileFeaturedCar');
        expect(within(featured).getByTestId('profileCarRowModel').props.children).toBe('model1');
        expect(screen.getByTestId('profileMyVehiclesTitle')).toBeDefined();
        expect(screen.getByTestId('profileViewReorderButton')).toBeDefined();
    });
});

test('should move the car up', async () => {
    const UserEvent = userEvent.setup();
    await openReorder(UserEvent);

    // aux bords, le bouton est désactivé
    const moveTheCarUp = screen.queryAllByTestId('moveTheCarUp');
    expect(moveTheCarUp[0].props.accessibilityState?.disabled).toBe(true);
    expect(moveTheCarUp[1].props.accessibilityState?.disabled).toBe(false);

    // rien n'est enregistré avant la confirmation
    expect(screen.getByTestId('reorderConfirmButton').props.accessibilityState?.disabled).toBe(true);
    await UserEvent.press(moveTheCarUp[1]);
    await waitFor(() => {
        expect(reorderModels()).toEqual(['model2', 'model1', 'model3']);
    });
    expect(await savedVins()).toEqual(['vin1', 'vin2', 'vin3']);

    await UserEvent.press(screen.getByTestId('reorderConfirmButton'));
    await waitFor(async () => {
        expect(mockSaveNativeAccount).toHaveBeenCalled();
        expect(await savedVins()).toEqual(['vin2', 'vin1', 'vin3']);
        // la page est rechargée, et la nouvelle première voiture est mise en avant
        expect(screen.queryAllByTestId('reorderCarsModal').length).toBe(0);
        expect(profileModels()).toEqual(['model2', 'model1', 'model3']);
    });
});

test('should move the car down', async () => {
    const UserEvent = userEvent.setup();
    await openReorder(UserEvent);

    const moveTheCarDown = screen.queryAllByTestId('moveTheCarDown');
    expect(moveTheCarDown[2].props.accessibilityState?.disabled).toBe(true);
    await UserEvent.press(moveTheCarDown[0]);
    await UserEvent.press(screen.queryAllByTestId('moveTheCarDown')[1]);
    await waitFor(() => {
        expect(reorderModels()).toEqual(['model2', 'model3', 'model1']);
    });

    await UserEvent.press(screen.getByTestId('reorderConfirmButton'));
    await waitFor(async () => {
        expect(await savedVins()).toEqual(['vin2', 'vin3', 'vin1']);
        expect(profileModels()).toEqual(['model2', 'model3', 'model1']);
    });
});

test('should discard the new order when closing', async () => {
    const UserEvent = userEvent.setup();
    await openReorder(UserEvent);

    await UserEvent.press(screen.queryAllByTestId('moveTheCarDown')[0]);
    await UserEvent.press(screen.getByTestId('reorderCloseButton'));
    await waitFor(() => {
        expect(screen.queryAllByTestId('reorderCarsModal').length).toBe(0);
    });
    expect(await savedVins()).toEqual(['vin1', 'vin2', 'vin3']);
    expect(profileModels()).toEqual(['model1', 'model2', 'model3']);

    // à la réouverture, l'écran repart de l'ordre enregistré
    await UserEvent.press(screen.getByTestId('profileViewReorderButton'));
    await waitFor(() => {
        expect(reorderModels()).toEqual(['model1', 'model2', 'model3']);
    });
});

test('should delete cars', async () => {
    const user = JSON.parse(await AsyncStorage.getItem('account') ?? "");
    const accountParsed = (await buildUserAccount(user, async () => null)).user;

    expect(accountParsed?.getCars().length).toBe(3);
    expect(accountParsed?.getCars()[0].car?.getVin()).toBe('vin1');
    expect(accountParsed?.getCars()[1].car?.getVin()).toBe('vin2');
    expect(accountParsed?.getCars()[2].car?.getVin()).toBe('vin3');

    // we should have 3 cars in order

    const UserEvent = userEvent.setup();
    render(<App />);
    await waitFor(async () => {
        expect(hasTab('account')).toBe(true);
    });

    // open the profile tab
    await selectTab('account');
    await waitFor(() => {
        expect(screen.getByTestId('profileView')).toBeDefined();
    });
    await waitFor(async () => {
        // verify the 3 buttons are available 
        const deleteTheCar = screen.queryAllByTestId('deleteTheCar');
        expect(deleteTheCar.length).toBe(3);
    });

    let deleteTheCar = screen.queryAllByTestId('deleteTheCar');
    // delete the last car
    await UserEvent.press(deleteTheCar[2]);
    let confirmCallback = AlertSpy.mock.calls[0][2][1].onPress;
    await act(async () => confirmCallback());

    await waitFor(async () => {
        // verify the widgets have been updated (useless in this case)
        const user = JSON.parse(await AsyncStorage.getItem('account') ?? "");
        const accountParsed = (await buildUserAccount(user, async () => null)).user;

        // verify the order of cars have been changed
        expect(accountParsed?.getCars().length).toBe(2);
        expect(accountParsed?.getCars()[0].car?.getVin()).toBe('vin1');
        expect(accountParsed?.getCars()[1].car?.getVin()).toBe('vin2');

        // and that the view has been rerendered
        const profileCarRowModel = screen.queryAllByTestId('profileCarRowModel');
        expect(profileCarRowModel.length).toBe(2);
        expect(profileCarRowModel[0].props.children).toBe('model1');
        expect(profileCarRowModel[1].props.children).toBe('model2');

    });


    deleteTheCar = screen.queryAllByTestId('deleteTheCar');
    // delete the first car
    await UserEvent.press(deleteTheCar[0]);
    confirmCallback = AlertSpy.mock.calls[1][2][1].onPress;
    await act(async () => confirmCallback());

    await waitFor(async () => {
        // verify the widgets have been updated (useless in this case)
        const user = JSON.parse(await AsyncStorage.getItem('account') ?? "");
        const accountParsed = (await buildUserAccount(user, async () => null)).user;

        // verify the order of cars have been changed
        expect(accountParsed?.getCars().length).toBe(1);
        expect(accountParsed?.getCars()[0].car?.getVin()).toBe('vin2');
        // and that the view has been rerendered
        const profileCarRowModel = screen.queryAllByTestId('profileCarRowModel');
        expect(profileCarRowModel.length).toBe(1);
        expect(profileCarRowModel[0].props.children).toBe('model2');
    });

    deleteTheCar = screen.queryAllByTestId('deleteTheCar');
    // delete the last car
    await UserEvent.press(deleteTheCar[0]);

    // the deleting is cancelled
    confirmCallback = AlertSpy.mock.calls[2][2][0].onPress;
    await act(async () => confirmCallback());
    // verify no changes
    // now try to delete the car
    await UserEvent.press(deleteTheCar[0]);
    const confirmCallback2 = AlertSpy.mock.calls[2][2][1].onPress;
    await act(async () => confirmCallback2());
    await waitFor(async () => {

    });
    await waitFor(async () => {
        // verify the widgets have been updated (useless in this case)
        const user = JSON.parse(await AsyncStorage.getItem('account') ?? "");
        const accountParsed = (await buildUserAccount(user, async () => null)).user;

        // verify the order of cars have been changed
        expect(accountParsed?.getCars().length).toBe(0);

        // and that the view has been rerendered
        const profileCarRowModel = screen.queryAllByTestId('profileCarRowModel');
        expect(profileCarRowModel.length).toBe(0);

        // the reorder button should not be displayed
        expect(screen.queryAllByTestId('profileViewReorderButton').length).toBe(0);
    });
});

test('should add a car', async () => {
    const user = userEvent.setup();
    render(<App />);
    await waitFor(async () => {
        expect(hasTab('account')).toBe(true);
    });
    // open the profile tab
    await selectTab('account');
    await waitFor(() => {
        expect(screen.getByTestId('profileView')).toBeDefined();
    });

    // open the add car modal
    const addACarButton = screen.getByTestId('profileViewAddCarButton');
    await user.press(addACarButton);
    await waitFor(() => {
        expect(screen.getByTestId('carMakerSelectView')).toBeDefined();
    });
});