import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import CarsViewContext from "../../../lib/Contexts/CarsViewContext";
import CarViewContext from "../../../lib/Contexts/CarViewContext";
import { availableChargeAction, ChargePauseResumeAction } from "../models/chargeControlAction";
import { createChargeControlSource } from "../services/createChargeControlSource";
import { ChargeControlSource } from "../types/chargeControlSource";

/**
 * Bouton « mettre en pause / reprendre la charge » de la carte batterie : commande proposée, feuille de confirmation, envoi.
 * Comme pour la climatisation, pas de rafraîchissement après l'envoi : la carte change au prochain fetch.
 */
export function useChargeControlController() {
    const { languageHandler } = useContext(MainContext);
    const { handleModalAnim } = useContext(CarsViewContext);
    const { apiHandler, account } = useContext(CarViewContext);

    const [source, setSource] = useState<ChargeControlSource | null>(null);
    const [isSheetOpen, setIsSheetOpen] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const isMounted = useRef(true);

    useEffect(() => {
        isMounted.current = true;
        return () => { isMounted.current = false; };
    }, []);

    // relu à chaque chargement : le code modèle d'une voiture ancienne est rattrapé après le premier fetch réseau
    useEffect(() => {
        let cancelled = false;
        createChargeControlSource(account)
            .then(next => { if (!cancelled) setSource(next); })
            .catch(() => { if (!cancelled) setSource(null); });
        return () => { cancelled = true; };
    }, [account, apiHandler]);

    const action = source === null ? null : availableChargeAction({
        isPlugged: apiHandler.getIsCarPlugged(),
        isCharging: apiHandler.getIsCarCharging(),
        isV2GOrV2L: apiHandler.getIsV2GOrV2L(),
        batteryLevel: apiHandler.getBatteryLevel(),
    });

    // la commande est figée à l'ouverture : un rafraîchissement pendant que la feuille est ouverte ne la change pas
    const [sheetAction, setSheetAction] = useState<ChargePauseResumeAction | null>(null);

    const openSheet = useCallback(() => {
        if (action === null) return;
        setSheetAction(action);
        setIsSheetOpen(true);
        handleModalAnim(true);
    }, [action, handleModalAnim]);

    const closeSheet = useCallback(() => {
        setIsSheetOpen(false);
        handleModalAnim(false);
    }, [handleModalAnim]);

    const confirm = useCallback(async () => {
        if (source === null || sheetAction === null) return;
        setIsSending(true);
        const accepted = await source.send(sheetAction);
        if (!isMounted.current) return;
        setIsSending(false);
        if (!accepted) {
            Alert.alert(languageHandler.getTranslation("error"), languageHandler.getTranslation("commandSendError"));
            return;
        }
        closeSheet();
        const messageKey = sheetAction === ChargePauseResumeAction.PAUSE ? "chargePauseSent" : "chargeResumeSent";
        Alert.alert(languageHandler.getTranslation("informationSent"), languageHandler.getTranslation(messageKey));
    }, [source, sheetAction, languageHandler, closeSheet]);

    return { action, sheetAction, isSheetOpen, openSheet, closeSheet, isSending, confirm };
}
