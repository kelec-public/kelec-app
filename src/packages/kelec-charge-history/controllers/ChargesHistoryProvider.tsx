import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Account from "../../../lib/clients/accounts/account";
import CarModel from "../../../lib/clients/cars/carModel";
import Charge from "../models/Charge";
import ChargesHistory from "../models/ChargesHistory";
import { createChargesSource } from "../services/createChargesSource";
import ChargeCostOverrides from "../models/ChargeCostOverrides";
import { ChargeCostOverridesRepository } from "../services/chargeCostOverridesRepository";
import ChargeProfileAssignments from "../models/ChargeProfileAssignments";
import { ChargeProfileAssignmentsRepository } from "../../kelec-charge-cost";
import { CarTypeRepository } from "../../kelec-garage";
import ChargeEdits, { ChargeCorrection } from "../models/ChargeEdits";
import { ChargeEditsRepository } from "../services/chargeEditsRepository";

type ChargesHistoryController = {
    /** VIN de la voiture (ses tarifs de l'électricité, ses prix saisis). */
    vin: string;
    /**
     * Historique affiché : les charges stockées, avec leurs corrections saisies à la main.
     * Indisponible (`hasError`) tant que rien n'a été chargé, ou si le constructeur n'est pas supporté.
     */
    history: ChargesHistory;
    /** Historique tel que stocké (données de la voiture, sans les corrections). */
    storedHistory: ChargesHistory;
    /** Synchronise avec l'API. À appeler seulement après un fetch batterie réussi. */
    sync: () => Promise<void>;
    /** Ajoute des charges importées à l'historique ; null si la source ne permet pas d'importer. */
    importCharges: ((charges: Charge[]) => Promise<void>) | null;
    /** Prix saisis à la main (stockés localement, quel que soit le constructeur). */
    costOverrides: ChargeCostOverrides;
    /** Enregistre le prix saisi pour une charge, ou le retire (`null` : retour au tarif). */
    setCostOverride: (charge: Charge, amount: number | null) => Promise<void>;
    /** Ajoute des prix saisis (import) ; une charge qui a déjà un prix saisi garde le sien. */
    importCostOverrides: (costs: ManualCost[]) => Promise<void>;
    /** Profils de recharge choisis pour les charges (stockés localement, quel que soit le constructeur). */
    profileAssignments: ChargeProfileAssignments;
    /** Enregistre le profil de recharge d'une charge. */
    setChargeProfile: (charge: Charge, profileId: string) => Promise<void>;
    /** Corrections des charges saisies à la main (stockées localement, quel que soit le constructeur). */
    edits: ChargeEdits;
    /** Enregistre la correction d'une charge, ou la retire (`null` : retour aux données de la voiture). */
    setChargeCorrection: (charge: Charge, correction: ChargeCorrection | null) => Promise<void>;
    /** Ajoute des corrections (import) ; une charge déjà corrigée garde sa correction. */
    importChargeCorrections: (corrections: ImportedCorrection[]) => Promise<void>;
    /** Seuil DC (kW) de la voiture, d'après son chargeur embarqué (voir `Charge.dcThresholdKw`). */
    dcThresholdKw: number;
    /** Relit le modèle de la voiture (il a pu être modifié depuis le montage). */
    reloadDcThreshold: () => Promise<void>;
};

/** Prix saisi à la main pour une charge (import). */
export type ManualCost = {
    charge: Charge;
    amount: number;
};

/** Correction d'une charge (import). */
export type ImportedCorrection = {
    charge: Charge;
    correction: ChargeCorrection;
};

const ChargesHistoryContext = createContext<ChargesHistoryController>({
    vin: '',
    history: ChargesHistory.unavailable(),
    storedHistory: ChargesHistory.unavailable(),
    sync: async () => { },
    importCharges: null,
    costOverrides: new ChargeCostOverrides(),
    setCostOverride: async () => { },
    importCostOverrides: async () => { },
    profileAssignments: new ChargeProfileAssignments(),
    setChargeProfile: async () => { },
    edits: new ChargeEdits(),
    setChargeCorrection: async () => { },
    importChargeCorrections: async () => { },
    dcThresholdKw: Charge.DC_THRESHOLD_KW,
    reloadDcThreshold: async () => { },
});

export const useChargesHistory = (): ChargesHistoryController => useContext(ChargesHistoryContext);

type Props = {
    readonly carModel: CarModel;
    readonly account: Account;
    readonly children: React.ReactNode;
};

/**
 * Historique de charge d'une voiture, partagé par la page voiture et l'écran d'historique.
 * Charge le cache au montage ; le réseau est déclenché de l'extérieur via `sync`.
 * Porte aussi les prix saisis et les corrections des charges, partagés par l'historique et l'écran de détail.
 */
export function ChargesHistoryProvider({ carModel, account, children }: Props): React.JSX.Element {
    const source = useMemo(
        () => createChargesSource(carModel, account),
        [carModel, account],
    );

    const [storedHistory, setStoredHistory] = useState<ChargesHistory>(ChargesHistory.unavailable);

    const isMounted = useRef(true);
    // Le cache ne doit pas écraser des données réseau arrivées avant lui.
    const hasNetworkData = useRef(false);

    useEffect(() => {
        isMounted.current = true;
        return () => {
            isMounted.current = false;
        };
    }, []);

    const commit = useCallback((charges: Charge[] | null) => {
        if (charges !== null && isMounted.current) {
            setStoredHistory(new ChargesHistory(charges));
        }
    }, []);

    useEffect(() => {
        hasNetworkData.current = false;
        source?.loadCached().then(charges => {
            if (!hasNetworkData.current) commit(charges);
        });
    }, [source, commit]);

    const sync = useCallback(async () => {
        if (!source) return;
        const charges = await source.syncFromNetwork();
        if (charges !== null) hasNetworkData.current = true;
        commit(charges);
    }, [source, commit]);

    const importCharges = useMemo(() => {
        const importIntoSource = source?.importCharges?.bind(source);
        if (!importIntoSource) return null;
        return async (charges: Charge[]) => {
            commit(await importIntoSource(charges));
        };
    }, [source, commit]);

    const vin = carModel.getVin();
    const [costOverrides, setCostOverrides] = useState(() => new ChargeCostOverrides());

    useEffect(() => {
        ChargeCostOverridesRepository.get(vin).then(loaded => {
            if (isMounted.current) setCostOverrides(loaded);
        });
    }, [vin]);

    const setCostOverride = useCallback(async (charge: Charge, amount: number | null) => {
        // relu avant l'écriture : le stockage fait foi
        const stored = await ChargeCostOverridesRepository.get(vin);
        const next = amount === null ? stored.without(charge) : stored.with(charge, amount);
        await ChargeCostOverridesRepository.save(vin, next);
        if (isMounted.current) setCostOverrides(next);
    }, [vin]);

    const importCostOverrides = useCallback(async (costs: ManualCost[]) => {
        const stored = await ChargeCostOverridesRepository.get(vin);
        const next = stored.withMissing(costs);
        await ChargeCostOverridesRepository.save(vin, next);
        if (isMounted.current) setCostOverrides(next);
    }, [vin]);

    const [profileAssignments, setProfileAssignments] = useState(() => new ChargeProfileAssignments());

    useEffect(() => {
        ChargeProfileAssignmentsRepository.get(vin).then(loaded => {
            if (isMounted.current) setProfileAssignments(ChargeProfileAssignments.fromJSON(loaded));
        });
    }, [vin]);

    const setChargeProfile = useCallback(async (charge: Charge, profileId: string) => {
        // relu avant l'écriture : le stockage fait foi (un profil supprimé a pu y faire passer des charges sur un autre)
        const stored = ChargeProfileAssignments.fromJSON(await ChargeProfileAssignmentsRepository.get(vin));
        const next = stored.with(charge, profileId);
        await ChargeProfileAssignmentsRepository.save(vin, next.toJSON());
        if (isMounted.current) setProfileAssignments(next);
    }, [vin]);

    const [edits, setEdits] = useState(() => new ChargeEdits());

    useEffect(() => {
        ChargeEditsRepository.get(vin).then(loaded => {
            if (isMounted.current) setEdits(loaded);
        });
    }, [vin]);

    const setChargeCorrection = useCallback(async (charge: Charge, correction: ChargeCorrection | null) => {
        // relu avant l'écriture : le stockage fait foi
        const stored = await ChargeEditsRepository.get(vin);
        const next = correction === null ? stored.without(charge) : stored.with(charge, correction);
        await ChargeEditsRepository.save(vin, next);
        if (isMounted.current) setEdits(next);
    }, [vin]);

    const importChargeCorrections = useCallback(async (corrections: ImportedCorrection[]) => {
        const stored = await ChargeEditsRepository.get(vin);
        const next = stored.withMissing(corrections);
        await ChargeEditsRepository.save(vin, next);
        if (isMounted.current) setEdits(next);
    }, [vin]);

    // historique affiché : corrections appliquées (une charge corrigée est une copie, jamais enregistrée)
    const history = useMemo(
        () => storedHistory.hasError ? storedHistory : new ChargesHistory(edits.applyTo(storedHistory.getCharges())),
        [storedHistory, edits],
    );

    // seuil AC / DC : dépend de la puissance AC maximale du modèle de la voiture
    const [dcThresholdKw, setDcThresholdKw] = useState(Charge.DC_THRESHOLD_KW);

    const reloadDcThreshold = useCallback(async () => {
        const carType = await CarTypeRepository.get(vin);
        if (isMounted.current) setDcThresholdKw(Charge.dcThresholdKw(carType?.getMaxAcCharging()));
    }, [vin]);

    useEffect(() => {
        reloadDcThreshold();
    }, [reloadDcThreshold]);

    const value = useMemo(
        () => ({
            vin, history, storedHistory, sync, importCharges, costOverrides, setCostOverride, importCostOverrides,
            profileAssignments, setChargeProfile,
            edits, setChargeCorrection, importChargeCorrections, dcThresholdKw, reloadDcThreshold,
        }),
        [
            vin, history, storedHistory, sync, importCharges, costOverrides, setCostOverride, importCostOverrides,
            profileAssignments, setChargeProfile,
            edits, setChargeCorrection, importChargeCorrections, dcThresholdKw, reloadDcThreshold,
        ],
    );

    return (
        <ChargesHistoryContext.Provider value={value}>
            {children}
        </ChargesHistoryContext.Provider>
    );
}
