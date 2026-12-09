import { Platform } from "react-native";
import KelecApiHandler from "../../../lib/clients/kelec-api/kelecApiHandler";
import { FeedbackForm } from "../models/FeedbackForm";

/**
 * Envoie la réponse à l'API Kelec (POST /forms/{key}/responses), avec la version de l'app, la plateforme et la langue.
 * Lève une erreur en cas d'échec (l'appelant l'ignore : on ne redemande pas).
 */
export const sendFeedback = async (form: FeedbackForm, choiceId: string, language: string): Promise<void> => {
    const pkg = require('../../../../package.json');
    await new KelecApiHandler().submitFormResponse(form.key, {
        answers: { [form.fieldId]: choiceId },
        app_version: pkg.version,
        platform: Platform.OS,
        language,
    });
};
