import { act, renderHook } from "@testing-library/react-native";
import Account, { CarMaker, MoveDirection } from "../../../src/lib/clients/accounts/account";
import CarModel from "../../../src/lib/clients/cars/carModel";
import { GarageCar } from "../../../src/packages/kelec-profile/controllers/useProfileController";
import { useReorderController } from "../../../src/packages/kelec-profile/controllers/useReorderController";

const garageCar = (vin: string): GarageCar => {
    const carModel = new CarModel(vin, `model ${vin}`, '', CarMaker.RENAULT);
    return { account: new Account('email', '', CarMaker.RENAULT, carModel), carModel };
};

const cars = [garageCar('vin1'), garageCar('vin2'), garageCar('vin3')];

test('déplace les voitures sans toucher au garage', () => {
    const { result } = renderHook(() => useReorderController(cars, true));
    expect(result.current.hasChanges).toBe(false);

    act(() => result.current.move(2, MoveDirection.UP));
    expect(result.current.vins()).toEqual(['vin1', 'vin3', 'vin2']);
    expect(result.current.hasChanges).toBe(true);
    expect(cars.map(car => car.carModel.getVin())).toEqual(['vin1', 'vin2', 'vin3']);

    // revenir à l'ordre de départ : plus rien à enregistrer
    act(() => result.current.move(1, MoveDirection.DOWN));
    expect(result.current.hasChanges).toBe(false);
});

test('repart de l\'ordre du garage à chaque ouverture', () => {
    const { result, rerender } = renderHook(
        ({ visible }: { visible: boolean }) => useReorderController(cars, visible),
        { initialProps: { visible: true } },
    );
    act(() => result.current.move(0, MoveDirection.DOWN));
    expect(result.current.hasChanges).toBe(true);

    rerender({ visible: false });
    rerender({ visible: true });
    expect(result.current.vins()).toEqual(['vin1', 'vin2', 'vin3']);
});
