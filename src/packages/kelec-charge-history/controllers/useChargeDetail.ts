import { useContext, useMemo, useState } from "react";
import { Alert } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import { computeCostBreakdown, defaultProfile, findProfile, parsePrice, profileTariffs, useTariffSettings } from "../../kelec-charge-cost";
import Charge from "../models/Charge";
import { ChargePriceSource, ManualPriceUnit } from "../models/ChargePrice";
import { chargeCost } from "../services/chargeCost";
import { convertManualInput, manualTotal, pricePerKwh } from "../services/manualPrice";
import { useChargesHistory } from "./ChargesHistoryProvider";

/** Même tolérance que `KnownChargeStarts` : la charge a pu être resynchronisée avec une seconde d'écart. */
const TOLERANCE_MS = 5 * 1000;

/**
 * Écran de détail d'une charge (charge simple, ou sous-charge d'une charge fusionnée) : la charge, son profil de recharge
 * (domicile, extérieur…), son coût au tarif du profil (et son détail heures pleines / creuses), et la source du prix.
 * Le profil, la source et la saisie sont un brouillon : rien n'est enregistré tant que `save` n'est pas appelé.
 * Un profil au prix variable n'a pas de tarif : le prix est celui saisi.
 */
export function useChargeDetail(chargeStartDate: string) {
    const { languageHandler } = useContext(MainContext);
    const { vin, history, costOverrides, setCostOverride, profileAssignments, setChargeProfile } = useChargesHistory();
    const [tariffSettings] = useTariffSettings(vin);

    const charge = useMemo(() => {
        const start = new Date(chargeStartDate).getTime();
        return history.getCharges().find(other => Math.abs(other.getStartDate().getTime() - start) <= TOLERANCE_MS) ?? null;
    }, [history, chargeStartDate]);
    const energy = charge?.getEnergyRecovered() ?? 0;

    const profiles = tariffSettings?.profiles ?? [];
    // profil enregistré (ou par défaut, s'il n'y en a pas ou s'il a été supprimé)
    const savedProfile = findProfile(profiles, charge ? profileAssignments.get(charge) : null);
    // `null` : pas encore changé (les profils sont lus après le premier affichage)
    const [draftProfileId, setDraftProfileId] = useState<string | null>(null);
    const profile = findProfile(profiles, draftProfileId ?? savedProfile?.id);
    const isProfileChanged = profile?.id !== savedProfile?.id;

    const savedManual = charge ? costOverrides.get(charge) : null;
    const savedSource: ChargePriceSource = savedManual === null ? 'tariff' : 'manual';

    const [chosenSource, setSource] = useState<ChargePriceSource>(savedSource);
    // prix variable : le prix est forcément saisi
    const source: ChargePriceSource = profile?.variablePrice ? 'manual' : chosenSource;
    const [unit, setUnit] = useState<ManualPriceUnit>('total');
    const [amount, setAmount] = useState(savedManual === null ? '' : String(savedManual));

    const tariffs = profileTariffs(profile);
    const chargingLoss = tariffSettings?.chargingLoss ?? 0;
    // prix avec le tarif seul (pertes comprises) ; aucun pour une session V2G
    const tariffCost = charge ? chargeCost(charge, tariffs, undefined, chargingLoss) : null;
    const tariffBreakdown = charge && !charge.isV2G
        ? computeCostBreakdown(charge.getStartDate(), charge.getEndDate(), energy, tariffs, chargingLoss)
        : null;

    const draftManual = manualTotal(parsePrice(amount), unit, energy);
    /** Coût affiché en haut de la carte : celui de la source choisie (brouillon compris). */
    const cost = source === 'manual' ? draftManual : tariffCost;
    // prix variable sans montant : le profil s'enregistre seul, le prix pourra être saisi plus tard
    const isAmountEmpty = amount.trim() === '';
    const isPriceChanged = profile?.variablePrice && isAmountEmpty
        ? savedManual !== null
        : source !== savedSource || (source === 'manual' && draftManual !== savedManual);
    const isDirty = isProfileChanged || isPriceChanged;

    const selectProfile = (profileId: string) => {
        // d'un prix variable vers un profil avec tarif : on repasse au tarif
        if (profile?.variablePrice && !findProfile(profiles, profileId)?.variablePrice) setSource('tariff');
        setDraftProfileId(profileId);
    };

    const changeUnit = (next: ManualPriceUnit) => {
        if (next === unit) return;
        setAmount(convertManualInput(draftManual, next, energy));
        setUnit(next);
    };

    const save = async () => {
        if (!charge) return;
        const canSaveWithoutPrice = source === 'tariff' || (profile?.variablePrice && isAmountEmpty);
        if (!canSaveWithoutPrice && draftManual === null) {
            Alert.alert(languageHandler.getTranslation("error"), languageHandler.getTranslation("invalidPrice"));
            return;
        }
        if (isProfileChanged && profile) {
            // profil par défaut : rien à retenir
            await setChargeProfile(charge, profile.id === defaultProfile(profiles)?.id ? null : profile.id);
        }
        await setCostOverride(charge, canSaveWithoutPrice ? null : draftManual);
        setDraftProfileId(null);
    };

    return {
        charge: charge as Charge | null,
        currency: tariffSettings?.currency ?? null,
        profiles,
        /** Profil de recharge choisi (brouillon compris). */
        profile,
        selectProfile,
        hasTariffs: tariffs.length > 0,
        chargingLoss,
        source,
        setSource,
        unit,
        changeUnit,
        amount,
        setAmount,
        /** Total du prix saisi (montant, ou prix au kWh × énergie), `null` s'il n'est pas valide. */
        draftManual,
        /** Prix enregistré à la main, ou `null`. */
        savedManual,
        tariffCost,
        tariffBreakdown,
        cost,
        costPerKwh: pricePerKwh(cost, energy),
        isDirty,
        save,
    };
}

export type ChargeDetailController = ReturnType<typeof useChargeDetail>;
