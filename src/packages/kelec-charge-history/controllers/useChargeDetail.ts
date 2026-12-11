import { useContext, useMemo, useState } from "react";
import { Alert } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import { computeCostBreakdown, parsePrice, useTariffSettings } from "../../kelec-charge-cost";
import Charge from "../models/Charge";
import { ChargePriceSource, ManualPriceUnit } from "../models/ChargePrice";
import { chargeCost } from "../services/chargeCost";
import { convertManualInput, manualTotal, pricePerKwh } from "../services/manualPrice";
import { useChargesHistory } from "./ChargesHistoryProvider";

/** Même tolérance que `KnownChargeStarts` : la charge a pu être resynchronisée avec une seconde d'écart. */
const TOLERANCE_MS = 5 * 1000;

/**
 * Écran de détail d'une charge (charge simple, ou sous-charge d'une charge fusionnée) : la charge, son coût au tarif
 * (et son détail heures pleines / creuses), et le choix de la source du prix, enregistré par `save`.
 * Le choix et la saisie sont un brouillon : rien n'est enregistré tant que `save` n'est pas appelé.
 */
export function useChargeDetail(chargeStartDate: string) {
    const { languageHandler } = useContext(MainContext);
    const { vin, history, costOverrides, setCostOverride } = useChargesHistory();
    const [tariffSettings] = useTariffSettings(vin);

    const charge = useMemo(() => {
        const start = new Date(chargeStartDate).getTime();
        return history.getCharges().find(other => Math.abs(other.getStartDate().getTime() - start) <= TOLERANCE_MS) ?? null;
    }, [history, chargeStartDate]);
    const energy = charge?.getEnergyRecovered() ?? 0;

    const savedManual = charge ? costOverrides.get(charge) : null;
    const savedSource: ChargePriceSource = savedManual === null ? 'homeTariff' : 'manual';

    const [source, setSource] = useState<ChargePriceSource>(savedSource);
    const [unit, setUnit] = useState<ManualPriceUnit>('total');
    const [amount, setAmount] = useState(savedManual === null ? '' : String(savedManual));

    const tariffs = tariffSettings?.tariffs ?? [];
    const chargingLoss = tariffSettings?.chargingLoss ?? 0;
    // prix avec le tarif seul (pertes comprises) ; aucun pour une session V2G
    const tariffCost = charge ? chargeCost(charge, tariffs, undefined, chargingLoss) : null;
    const tariffBreakdown = charge && !charge.isV2G
        ? computeCostBreakdown(charge.getStartDate(), charge.getEndDate(), energy, tariffs, chargingLoss)
        : null;

    const draftManual = manualTotal(parsePrice(amount), unit, energy);
    /** Coût affiché en haut de la carte : celui de la source choisie (brouillon compris). */
    const cost = source === 'manual' ? draftManual : tariffCost;
    const isDirty = source !== savedSource || (source === 'manual' && draftManual !== savedManual);

    const changeUnit = (next: ManualPriceUnit) => {
        if (next === unit) return;
        setAmount(convertManualInput(draftManual, next, energy));
        setUnit(next);
    };

    const save = async () => {
        if (!charge) return;
        if (source === 'homeTariff') {
            await setCostOverride(charge, null);
            return;
        }
        if (draftManual === null) {
            Alert.alert(languageHandler.getTranslation("error"), languageHandler.getTranslation("invalidPrice"));
            return;
        }
        await setCostOverride(charge, draftManual);
    };

    return {
        charge: charge as Charge | null,
        currency: tariffSettings?.currency ?? null,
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
