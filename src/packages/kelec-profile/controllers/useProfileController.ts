import { useCallback, useContext, useMemo, useState } from "react";
import { Alert } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import Account from "../../../lib/clients/accounts/account";
import CarModel from "../../../lib/clients/cars/carModel";
import { ViewsAvailable } from "../../../Main";
import { GarageService } from "../../kelec-garage";

export type GarageCar = {
    account: Account;
    carModel: CarModel;
};

/** Page compte : liste des voitures, écran « Modifier l'ordre » et actions sur chaque voiture. */
export function useProfileController() {
    const { languageHandler, currentUser, reloadUser, setCurrentView } = useContext(MainContext);

    const [isReordering, setIsReordering] = useState(false);

    const cars = useMemo<GarageCar[]>(
        () => currentUser.getCars().flatMap(account => {
            const carModel = account.getCar();
            return carModel ? [{ account, carModel }] : [];
        }),
        [currentUser],
    );

    const garage = useMemo(() => new GarageService(currentUser), [currentUser]);

    /** Enregistre puis recharge l'utilisateur pour mettre toute l'app à jour. */
    const run = useCallback(async (action: () => Promise<void>) => {
        await action();
        reloadUser();
    }, [reloadUser]);

    const confirmDelete = useCallback((car: GarageCar) => {
        Alert.alert(
            languageHandler.getTranslation("deleteVehicle"),
            languageHandler.getTranslation("deleteVehicleMessage"),
            [
                {
                    text: languageHandler.getTranslation("cancel"),
                    onPress: () => { },
                    style: "cancel",
                },
                {
                    text: languageHandler.getTranslation("confirm"),
                    onPress: () => {
                        run(() => garage.deleteCar(car.carModel.getVin()));
                    },
                },
            ],
        );
    }, [languageHandler, run, garage]);

    const saveOrder = useCallback(async (vins: string[]) => {
        setIsReordering(false);
        await run(() => garage.reorderCars(vins));
    }, [run, garage]);

    return {
        /** La première voiture est mise en avant (grande carte), les autres sont dans « Mes véhicules ». */
        cars,
        hasMultipleCars: cars.length > 1,

        isReordering,
        openReorder: () => setIsReordering(true),
        closeReorder: () => setIsReordering(false),
        saveOrder,

        openAddCar: () => setCurrentView(ViewsAvailable.LOGIN),
        renameCar: (vin: string, name: string) => run(() => garage.renameCar(vin, name)),
        confirmDelete,
    };
}
