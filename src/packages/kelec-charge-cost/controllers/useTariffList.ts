import { useEffect, useRef, useState } from "react";
import { findProfile } from "../models/ChargeProfile";
import { Currency } from "../models/Tariff";
import { parseChargingLoss } from "../models/tariffDraft";
import { TariffRepository } from "../services/tariffRepository";
import { useTariffSettings } from "./useTariffSettings";

/**
 * Page des tarifs d'une voiture : mise à jour à chaque enregistrement (au retour de la saisie d'un tarif ou d'un profil),
 * choix de la devise, pertes à la recharge (enregistrées à chaque saisie valide), et profil de recharge affiché
 * (`initialProfileId`, sinon le profil par défaut ; un profil qui vient d'être créé est affiché à son tour).
 */
export function useTariffList(vin: string, initialProfileId?: string) {
    const [settings, setSettings] = useTariffSettings(vin);
    const [selectedProfileId, setSelectedProfileId] = useState(initialProfileId);

    // un profil ajouté (retour de la page du nouveau profil) est affiché
    const knownProfileIds = useRef<string[] | null>(null);
    useEffect(() => {
        if (!settings) return;
        const ids = settings.profiles.map(profile => profile.id);
        const added = knownProfileIds.current && ids.find(id => !knownProfileIds.current?.includes(id));
        if (added) setSelectedProfileId(added);
        knownProfileIds.current = ids;
    }, [settings]);

    // profil supprimé, ou pas encore choisi : le profil par défaut
    const selectedProfile = settings ? findProfile(settings.profiles, selectedProfileId) : undefined;
    const [chargingLossText, setChargingLossText] = useState<string | null>(null);

    // texte repris des pertes enregistrées à la première lecture ; ensuite, la saisie reste telle quelle (« 10, » en cours de frappe)
    const isLoaded = settings !== null;
    useEffect(() => {
        if (!isLoaded) return setChargingLossText(null);
        setChargingLossText(current => current ?? (settings.chargingLoss ? String(settings.chargingLoss) : ''));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoaded]);

    const isChargingLossValid = chargingLossText === null || parseChargingLoss(chargingLossText) !== null;

    const changeChargingLoss = async (text: string) => {
        setChargingLossText(text);
        const chargingLoss = parseChargingLoss(text);
        if (!settings || chargingLoss === null) return;
        const next = { ...settings, chargingLoss };
        await TariffRepository.save(vin, next);
    };

    const setCurrency = async (currency: Currency) => {
        if (!settings) return;
        const next = { ...settings, currency };
        await TariffRepository.save(vin, next);
        setSettings(next);
    };

    return {
        settings,
        selectedProfile,
        selectProfile: setSelectedProfileId,
        setCurrency,
        chargingLossText: chargingLossText ?? '',
        isChargingLossValid,
        changeChargingLoss,
    };
}
