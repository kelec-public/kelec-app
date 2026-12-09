import { AppStorage } from "../../kelec-storage/appStorage";
import { FeedbackForm, FeedbackState } from "../models/FeedbackForm";

/** Clé AsyncStorage (globale, pas par voiture) d'un formulaire : `feedback/<clé du formulaire>`. À ne pas renommer. */
const storageKey = (form: FeedbackForm): string => `feedback/${form.key}`;

const EMPTY_STATE: FeedbackState = { openings: 0, done: false };

export const FeedbackRepository = {
    async get(form: FeedbackForm): Promise<FeedbackState> {
        try {
            return { ...EMPTY_STATE, ...await AppStorage.getJSON<FeedbackState>(storageKey(form)) };
        } catch {
            return EMPTY_STATE;
        }
    },

    async save(form: FeedbackForm, state: FeedbackState): Promise<void> {
        await AppStorage.setJSON(storageKey(form), state);
    },
};

/** La question est posée à partir de l'ouverture `afterOpenings`, tant qu'elle n'a pas été traitée. */
export const shouldAskFeedback = (form: FeedbackForm, state: FeedbackState): boolean =>
    !state.done && state.openings >= form.afterOpenings;
