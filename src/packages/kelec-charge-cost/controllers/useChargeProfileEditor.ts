import { useContext, useEffect, useState } from "react";
import { Alert } from "react-native";
import uuid from 'react-native-uuid';
import MainContext from "../../../lib/Contexts/MainContext";
import { ChargeProfile, CHARGE_PROFILE_ICONS, defaultProfile, nameToStore, profileName, withProfile } from "../models/ChargeProfile";
import { TariffSettings } from "../models/Tariff";
import { TariffRepository } from "../services/tariffRepository";
import { ChargeProfileAssignmentsRepository } from "../services/chargeProfileAssignmentsRepository";

/** Profil en cours de saisie. */
export type ChargeProfileDraft = {
    name: string;
    icon: string;
    variablePrice: boolean;
};

/**
 * Page d'un profil de recharge de la voiture : celui dont l'id est donné, ou un nouveau profil.
 * Nom, icône et type de prix (tarif connu ou prix variable). `onDone` est appelé après l'enregistrement ou la suppression.
 * Le profil par défaut (le premier) ne se supprime pas.
 */
export function useChargeProfileEditor(vin: string, profileId: string | undefined, onDone: () => void) {
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);

    const [settings, setSettings] = useState<TariffSettings | null>(null);
    const [profile, setProfile] = useState<ChargeProfile | null>(null);
    const [draft, setDraft] = useState<ChargeProfileDraft | null>(null);

    useEffect(() => {
        TariffRepository.get(vin).then(loaded => {
            const existing = loaded.profiles.find(other => other.id === profileId) ?? null;
            setSettings(loaded);
            setProfile(existing);
            setDraft(existing
                ? { name: profileName(existing, t), icon: existing.icon, variablePrice: !!existing.variablePrice }
                : { name: '', icon: CHARGE_PROFILE_ICONS[0], variablePrice: false });
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [vin, profileId]);

    const updateDraft = (patch: Partial<ChargeProfileDraft>) => {
        setDraft(current => current && { ...current, ...patch });
    };

    const save = async () => {
        if (!settings || !draft) return;
        if (draft.name.trim() === '') {
            Alert.alert(t("error"), t("chargeProfileNameRequired"));
            return;
        }
        const id = profile?.id ?? uuid.v4() as string;
        const name = nameToStore(id, draft.name, t);
        const next: ChargeProfile = {
            id,
            ...(name ? { name } : {}),
            icon: draft.icon,
            ...(draft.variablePrice ? { variablePrice: true } : {}),
            // passer au prix variable garde les tarifs (ignorés), pour pouvoir revenir en arrière
            tariffs: profile?.tariffs ?? [],
        };
        await TariffRepository.save(vin, { ...settings, profiles: withProfile(settings.profiles, next) });
        onDone();
    };

    const isDefault = !!profile && defaultProfile(settings?.profiles ?? [])?.id === profile.id;

    /**
     * Suppression, après confirmation : le message dit combien de charges passent au profil par défaut.
     * Leurs rattachements sont réécrits avec l'id du profil par défaut, puis le profil et ses tarifs sont supprimés.
     */
    const remove = async () => {
        const fallback = settings && defaultProfile(settings.profiles);
        if (!settings || !profile || isDefault || !fallback) return;
        const count = await ChargeProfileAssignmentsRepository.count(vin, profile.id);
        const message = count === 0
            ? t("deleteChargeProfileMessage")
            : t("deleteChargeProfileWithChargesMessage")
                .replace('{count}', String(count))
                .replace('{profile}', profileName(fallback, t));
        Alert.alert(t("deleteChargeProfile"), message, [
            { text: t("cancel"), style: 'cancel' },
            {
                text: t("confirm"), style: 'destructive', onPress: async () => {
                    await ChargeProfileAssignmentsRepository.reassign(vin, profile.id, fallback.id);
                    await TariffRepository.save(vin, { ...settings, profiles: settings.profiles.filter(other => other.id !== profile.id) });
                    onDone();
                },
            },
        ]);
    };

    return {
        draft,
        isNew: settings !== null && profile === null,
        canDelete: !!profile && !isDefault,
        updateDraft,
        save,
        remove,
    };
}
