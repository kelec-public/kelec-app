import { useContext, useEffect, useState } from "react";
import { Alert } from "react-native";
import uuid from 'react-native-uuid';
import MainContext from "../../../lib/Contexts/MainContext";
import { ChargeProfile, findProfile, withProfile } from "../models/ChargeProfile";
import { Tariff, TariffSettings } from "../models/Tariff";
import { draftFromTariff, newDraft, TariffDraft, tariffFromDraft } from "../models/tariffDraft";
import { TariffRepository } from "../services/tariffRepository";
import { canDeleteTariff, deleteTariff, upsertTariff } from "../services/tariffList";

/**
 * Page de saisie d'un tarif d'un profil de recharge de la voiture : celui dont l'id est donné, ou un nouveau tarif.
 * `profileId` absent : le profil par défaut. `onDone` est appelé après l'enregistrement ou la suppression.
 */
export function useTariffEditor(vin: string, profileId: string | undefined, tariffId: string | undefined, onDone: () => void) {
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);

    const [settings, setSettings] = useState<TariffSettings | null>(null);
    const [draft, setDraft] = useState<TariffDraft | null>(null);

    useEffect(() => {
        TariffRepository.get(vin).then(loaded => {
            const tariffs = findProfile(loaded.profiles, profileId)?.tariffs ?? [];
            const tariff = tariffs.find(other => other.id === tariffId);
            setSettings(loaded);
            setDraft(tariff ? draftFromTariff(tariff) : newDraft(uuid.v4() as string, tariffs, new Date()));
        });
    }, [vin, profileId, tariffId]);

    const profile: ChargeProfile | undefined = settings ? findProfile(settings.profiles, profileId) : undefined;
    const tariffs = profile?.tariffs ?? [];

    const showError = (errorKey: string) => Alert.alert(t("error"), t(errorKey));

    const updateDraft = (patch: Partial<TariffDraft>) => {
        setDraft(current => current && { ...current, ...patch });
    };

    const saveTariffs = async (next: Tariff[]) => {
        if (!settings || !profile) return;
        await TariffRepository.save(vin, { ...settings, profiles: withProfile(settings.profiles, { ...profile, tariffs: next }) });
        onDone();
    };

    const save = async () => {
        if (!draft) return;
        const tariff = tariffFromDraft(draft);
        if (!tariff.ok) return showError(tariff.errorKey);
        const next = upsertTariff(tariffs, tariff.value);
        if (!next.ok) return showError(next.errorKey);
        await saveTariffs(next.value);
    };

    const remove = () => {
        if (!draft) return;
        const next = deleteTariff(tariffs, draft.id);
        if (!next.ok) return showError(next.errorKey);
        Alert.alert(t("deleteTariff"), t("deleteTariffMessage"), [
            { text: t("cancel"), style: 'cancel' },
            { text: t("confirm"), style: 'destructive', onPress: () => saveTariffs(next.value) },
        ]);
    };

    return {
        settings,
        profile,
        tariffs,
        draft,
        // un nouveau tarif n'est pas encore dans la liste : rien à supprimer
        canDelete: !!draft && canDeleteTariff(tariffs, draft.id),
        updateDraft,
        save,
        remove,
    };
}
