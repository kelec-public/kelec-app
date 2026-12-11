import { useContext, useMemo, useState } from "react";
import { Alert } from "react-native";
import MainContext from "../../../lib/Contexts/MainContext";
import Charge from "../models/Charge";
import { applyCorrection } from "../models/ChargeEdits";
import { ChargeEditDraft, correctionFromDraft, draftFrom } from "../services/chargeEditDraft";
import { useChargesHistory } from "./ChargesHistoryProvider";

/** Même tolérance que `KnownChargeStarts`. */
const TOLERANCE_MS = 5 * 1000;

/**
 * Mode édition du détail d'une charge : brouillon des champs corrigeables (initialisé avec les valeurs affichées),
 * enregistrement de la correction (seuls les champs qui diffèrent des données de la voiture), retour aux données de la voiture.
 * `onDone` est appelé après l'enregistrement ou le retour aux données de la voiture.
 */
export function useChargeEditor(chargeStartDate: string, onDone: () => void) {
    const { languageHandler, appPreferences } = useContext(MainContext);
    const { storedHistory, edits, setChargeCorrection, dcThresholdKw } = useChargesHistory();
    const inMiles = !!appPreferences.displayMiles;

    /** La charge telle que stockée (données de la voiture). */
    const stored = useMemo(() => {
        const start = new Date(chargeStartDate).getTime();
        return storedHistory.getCharges().find(other => Math.abs(other.getStartDate().getTime() - start) <= TOLERANCE_MS) ?? null;
    }, [storedHistory, chargeStartDate]);
    const correction = stored ? edits.get(stored) : null;

    const [draft, setDraft] = useState<ChargeEditDraft | null>(() => {
        if (!stored) return null;
        return draftFrom(correction ? applyCorrection(stored, correction) : stored, inMiles);
    });
    /** Valeurs de la voiture, pour revenir à l'une d'elles. */
    const storedDraft = useMemo(() => stored && draftFrom(stored, inMiles), [stored, inMiles]);

    const update = (patch: Partial<ChargeEditDraft>) => setDraft(current => current && { ...current, ...patch });

    const save = async () => {
        if (!stored || !draft) return;
        const result = correctionFromDraft(stored, draft, inMiles);
        if (typeof result === 'string') {
            const message = result === 'endBeforeStart' ? "chargeEndBeforeStart" : "invalidChargeEdit";
            Alert.alert(languageHandler.getTranslation("error"), languageHandler.getTranslation(message));
            return;
        }
        await setChargeCorrection(stored, result);
        onDone();
    };

    const resetAll = async () => {
        if (!stored) return;
        await setChargeCorrection(stored, null);
        onDone();
    };

    return {
        stored: stored as Charge | null,
        draft,
        storedDraft,
        update,
        /** Type de courant déduit de la puissance des valeurs de la voiture (choix « Auto »). */
        autoIsDC: stored ? stored.isDCByPower(dcThresholdKw) : false,
        isEdited: correction !== null,
        save,
        resetAll,
    };
}

export type ChargeEditorController = ReturnType<typeof useChargeEditor>;
