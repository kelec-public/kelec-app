import { useCallback, useContext, useMemo, useState } from "react";
import { Alert } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import Account from "../../../lib/clients/accounts/account";
import CarModel from "../../../lib/clients/cars/carModel";
import { ViewsAvailable } from "../../../Main";
import { CarImageRepository, CarPhotoCrop, GarageService } from "../../kelec-garage";
import { CarPhoto, pickCarPhoto } from "../services/pickCarPhoto";

/** Photo d'une voiture en cours de recadrage, avec son cadrage précédent (photo déjà recadrée qu'on ajuste). */
export type CarPhotoEdit = {
    readonly vin: string;
    readonly photo: CarPhoto;
    readonly crop?: CarPhotoCrop;
};

export type GarageCar = {
    account: Account;
    carModel: CarModel;
};

/** Page compte : liste des voitures, écran « Modifier l'ordre » et actions sur chaque voiture. */
export function useProfileController() {
    const { currentUser, reloadUser, setCurrentView, languageHandler } = useContext(MainContext);

    const [isReordering, setIsReordering] = useState(false);
    const [photoCrop, setPhotoCrop] = useState<CarPhotoEdit>();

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

    const showImageError = useCallback(() => {
        Alert.alert(languageHandler.getTranslation("carImageError"));
    }, [languageHandler]);

    /**
     * Image de la voiture : ouvre la galerie, puis l'écran de recadrage. Si l'utilisateur a déjà mis sa propre photo,
     * propose d'abord d'en choisir une autre ou de revenir à l'image d'origine.
     * Les vues qui affichent l'image sont mises à jour par `CarImageRepository` (pas besoin de `reloadUser`).
     */
    const changeCarImage = useCallback(async (vin: string) => {
        const choosePhoto = async () => {
            const result = await pickCarPhoto();
            if (result.kind === 'picked') setPhotoCrop({ vin, photo: result.photo });
            else if (result.kind === 'error') showImageError();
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
    }, [languageHandler, showImageError]);

    /**
     * Appui sur l'image : reprend le recadrage de la photo de l'utilisateur (photo d'origine et cadrage enregistrés).
     * Sans photo à reprendre (image du constructeur, ou photo enregistrée avant cette fonctionnalité), fait comme le bouton « Image ».
     */
    const adjustCarImage = useCallback(async (vin: string) => {
        const source = await CarImageRepository.getCustomSource(vin);
        if (!source) {
            await changeCarImage(vin);
            return;
        }
        setPhotoCrop({ vin, photo: { image: source.photo, width: source.width, height: source.height }, crop: source.crop });
    }, [changeCarImage]);

    /** Recadrage confirmé : la photo recadrée devient l'image de la voiture ; la photo d'origine et le cadrage sont gardés. */
    const saveCroppedPhoto = useCallback(async (image: string, crop: CarPhotoCrop) => {
        setPhotoCrop(undefined);
        if (!photoCrop) return;
        const { vin, photo } = photoCrop;
        await CarImageRepository.saveCustom(vin, image, { photo: photo.image, width: photo.width, height: photo.height, crop });
    }, [photoCrop]);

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
        adjustCarImage,

        /** Photo à recadrer (écran de recadrage ouvert), sinon undefined. */
        photoCrop,
        saveCroppedPhoto,
        cancelPhotoCrop: () => setPhotoCrop(undefined),
        /** Le recadrage n'a pas pu être enregistré. */
        failPhotoCrop: () => {
            setPhotoCrop(undefined);
            showImageError();
        },
    };
}
