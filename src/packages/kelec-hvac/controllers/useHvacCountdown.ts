import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { getHvacCountdown } from "../models/HvacCycle";

export function useHvacCountdown(launchedAt: number | null, isRunning: boolean, refresh?: () => Promise<void>) {
    const [minutes, setMinutes] = useState<number | null>(null);

    useEffect(() => {
        if (launchedAt === null) {
            setMinutes(null);
            return;
        }

        let timer: ReturnType<typeof setTimeout>;
        const update = () => {
            clearTimeout(timer);
            const countdown = getHvacCountdown(launchedAt, Date.now());
            setMinutes(isRunning && countdown ? countdown.minutes : null);
            if (countdown && isRunning) timer = setTimeout(update, countdown.nextUpdateMs);
            return countdown;
        };
        if (!update()) return;

        // iOS passe aussi par « inactive » lors d'une alerte. Seul un retour
        // d'arrière-plan justifie de redemander le statut de la voiture.
        let backgrounded = AppState.currentState === 'background';
        const subscription = AppState.addEventListener('change', state => {
            if (state === 'background') backgrounded = true;
            if (state === 'active' && backgrounded) {
                backgrounded = false;
                if (update()) refresh?.().catch(() => { /* On conserve le dernier statut connu. */ });
            }
        });
        return () => {
            clearTimeout(timer);
            subscription.remove();
        };
    }, [launchedAt, isRunning, refresh]);

    return isRunning && launchedAt !== null ? minutes : null;
}
