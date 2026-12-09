import { useCallback, useContext, useEffect, useRef, useState } from "react";
import MainContext from "../../../lib/Contexts/MainContext";
import { FeedbackForm } from "../models/FeedbackForm";
import { FeedbackRepository, shouldAskFeedback } from "../services/feedbackRepository";
import { sendFeedback } from "../services/feedbackSender";

/**
 * Question posée sur un écran : compte ses ouvertures (une par montage) et ouvre la fenêtre à partir de
 * `form.afterOpenings`, tant que l'utilisateur n'a pas répondu. Fermer sans répondre la repropose à l'ouverture suivante.
 * Une réponse n'est envoyée qu'une fois : elle est notée comme faite avant l'envoi, et un échec de l'envoi est ignoré.
 */
export function useFeedbackPrompt(form: FeedbackForm) {
    const { languageHandler } = useContext(MainContext);
    const [visible, setVisible] = useState(false);
    const counted = useRef(false);

    useEffect(() => {
        if (counted.current) return; // une seule ouverture comptée par montage (StrictMode rejoue les effets)
        counted.current = true;
        (async () => {
            const state = await FeedbackRepository.get(form);
            const next = { ...state, openings: state.openings + 1 };
            await FeedbackRepository.save(form, next);
            if (shouldAskFeedback(form, next)) setVisible(true);
        })().catch(() => { /* stockage indisponible : on ne pose pas la question */ });
    }, [form]);

    const answer = useCallback(async (choiceId: string) => {
        setVisible(false);
        try {
            const state = await FeedbackRepository.get(form);
            await FeedbackRepository.save(form, { ...state, done: true });
            await sendFeedback(form, choiceId, languageHandler.getLanguage());
        } catch {
            // tant pis : la question ne sera pas reposée
        }
    }, [form, languageHandler]);

    const close = useCallback(() => setVisible(false), []);

    return { visible, answer, close };
}
