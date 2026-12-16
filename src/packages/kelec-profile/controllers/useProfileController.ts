import { useCallback, useContext, useMemo, useState } from "react";
import { Alert } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import Account from "../../../lib/clients/accounts/account";
import CarModel from "../../../lib/clients/cars/carModel";
import { ViewsAvailable } from "../../../Main";
import { CarImageRepository, GarageService } from "../../kelec-garage";
import { pickCarPhoto } from "../services/pickCarPhoto";

export type GarageCar = {
    account: Account;
    carModel: CarModel;
};

/** Page compte : liste des voitures, écran « Modifier l'ordre » et actions sur chaque voiture. */
export function useProfileController() {
    const { currentUser, reloadUser, setCurrentView, languageHandler } = useContext(MainContext);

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

    const deleteCar = useCallback((car: GarageCar) => run(() => garage.deleteCar(car.carModel.getVin())), [run, garage]);

    /**
     * Image de la voiture : ouvre la galerie. Si l'utilisateur a déjà mis sa propre photo,
     * propose d'abord d'en choisir une autre ou de revenir à l'image d'origine.
     * Les vues qui affichent l'image sont mises à jour par `CarImageRepository` (pas besoin de `reloadUser`).
     */
    const changeCarImage = useCallback(async (vin: string) => {
        const choosePhoto = async () => {
            const result = await pickCarPhoto();
            if (result.kind === 'picked') await CarImageRepository.saveCustom(vin, result.image);
            else if (result.kind === 'error') Alert.alert(languageHandler.getTranslation("carImageError"));
        };

        if (!(await CarImageRepository.hasCustom(vin))) {
            await choosePhoto();
            return;
        }
        Alert.alert(languageHandler.getTranslation("changeCarImage"), undefined, [
            { text: languageHandler.getTranslation("cancel"), style: 'cancel' },
            { text: languageHandler.getTranslation("restoreCarImage"), onPress: () => CarImageRepository.restoreOriginal(vin) },
            { text: languageHandler.getTranslation("chooseCarPhoto"), onPress: choosePhoto },
        ]);
    }, [languageHandler]);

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
        deleteCar,
        changeCarImage,
    };
}
