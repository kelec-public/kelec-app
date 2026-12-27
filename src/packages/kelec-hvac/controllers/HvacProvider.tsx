import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Account from "../../../lib/clients/accounts/account";
import CarModel from "../../../lib/clients/cars/carModel";
import HvacStatus from "../models/HvacStatus";
import { createHvacSource } from "../services/createHvacSource";
import { LastHvacLaunch } from "../services/lastHvacLaunch";

type HvacController = {
    status: HvacStatus;
    launchedAt: number | null;
    /** Synchronise le statut avec l'API. À appeler seulement après un fetch batterie réussi. */
    sync: () => Promise<void>;
    launch: (temperature: number) => Promise<boolean>;
    /** Vrai si la climatisation peut être arrêtée à distance pour ce constructeur. */
    canStop: boolean;
    stop: () => Promise<boolean>;
};

const HvacContext = createContext<HvacController>({
    status: HvacStatus.unknown(),
    launchedAt: null,
    sync: async () => { },
    launch: async () => false,
    canStop: false,
    stop: async () => false,
});

export const useHvac = (): HvacController => useContext(HvacContext);

type Props = {
    readonly carModel: CarModel;
    readonly account: Account;
    readonly children: React.ReactNode;
};

/**
 * Climatisation d'une voiture : statut (cache au montage, réseau via `sync`), commandes de lancement et d'arrêt.
 */
export function HvacProvider({ carModel, account, children }: Props): React.JSX.Element {
    const source = useMemo(() => createHvacSource(carModel, account), [carModel, account]);
    const vin = carModel.getVin();

    const [status, setStatus] = useState<HvacStatus>(HvacStatus.unknown);
    const [launchedAt, setLaunchedAt] = useState<number | null>(null);

    const isMounted = useRef(true);
    // Le cache ne doit pas écraser un statut réseau arrivé avant lui.
    const hasNetworkData = useRef(false);

    useEffect(() => {
        isMounted.current = true;
        return () => {
            isMounted.current = false;
        };
    }, []);

    const commit = useCallback((next: HvacStatus | null) => {
        if (next !== null && isMounted.current) setStatus(next);
    }, []);

    useEffect(() => {
        hasNetworkData.current = false;
        source.loadCachedStatus().then(cached => {
            if (!hasNetworkData.current) commit(cached);
        });
    }, [source, commit]);

    useEffect(() => {
        LastHvacLaunch.get(vin).then(cached => {
            if (isMounted.current) setLaunchedAt(current => current ?? cached);
        }).catch(() => { /* Le statut reste utilisable sans estimation. */ });
    }, [vin]);

    const sync = useCallback(async () => {
        const fetched = await source.syncStatus();
        if (fetched !== null) hasNetworkData.current = true;
        commit(fetched);
    }, [source, commit]);

    const launch = useCallback(async (temperature: number) => {
        const sentAt = Date.now();
        if (!await source.launch(temperature)) return false;

        if (isMounted.current) setLaunchedAt(sentAt);
        // Une erreur de stockage ne doit pas faire croire que la commande a échoué.
        await LastHvacLaunch.save(vin, sentAt).catch(() => {});
        return true;
    }, [source, vin]);
    const stop = useCallback(() => source.stop(), [source]);

    const value = useMemo(
        () => ({ status, launchedAt, sync, launch, canStop: source.canStop, stop }),
        [status, launchedAt, sync, launch, source, stop],
    );

    return (
        <HvacContext.Provider value={value}>
            {children}
        </HvacContext.Provider>
    );
}
