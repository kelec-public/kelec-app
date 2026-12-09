/** Un choix de réponse : identifiant de l'API Kelec, libellé (clé de traduction), icône MaterialIcons du bouton. */
export type FeedbackChoice = {
    id: string;
    labelKey: string;
    icon?: string;
};

/**
 * Formulaire de l'API Kelec (GET /forms) codé en dur : une question à choix unique (`radio`).
 * Les libellés sont des clés de traduction ; les identifiants doivent rester ceux de l'API (les réponses y renvoient).
 */
export type FeedbackForm = {
    /** Clé du formulaire dans l'API ; sert aussi à la clé de stockage. */
    key: string;
    titleKey: string;
    fieldId: string;
    questionKey: string;
    /** Le premier choix est mis en avant (bouton principal). */
    choices: FeedbackChoice[];
    /** La question est posée à partir de cette ouverture de l'écran. */
    afterOpenings: number;
};

/** Suivi enregistré sur le téléphone pour un formulaire : ouvertures de l'écran, et question déjà traitée (réponse envoyée ou en échec). */
export type FeedbackState = {
    openings: number;
    done: boolean;
};

/** « Que pensez-vous du nouvel historique des charges ? », posée à la 10e ouverture de l'historique. */
export const CHARGES_HISTORY_FEEDBACK: FeedbackForm = {
    key: 'new-charge-interface',
    titleKey: 'new_charge_interface',
    fieldId: '8238b681',
    questionKey: 'whatDoYouThinkAboutTheNewChargeHistoryExperience',
    choices: [
        { id: '580f643a', labelKey: 'iLikeIt', icon: 'thumb-up-off-alt' },
        { id: 'bf3bfc0a', labelKey: 'iDontLikeIt', icon: 'thumb-down-off-alt' },
    ],
    afterOpenings: 10,
};
