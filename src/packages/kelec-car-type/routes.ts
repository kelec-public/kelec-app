import { Edge } from "react-native-safe-area-context";

/** Route du formulaire du modèle de la voiture, à enregistrer dans chaque navigateur qui l'ouvre. */
export const CAR_TYPE_ROUTE = 'CarModelSelector' as const;

/** Paramètres sérialisables (pas d'objet CarModel ni de callback : l'action de fin est une prop de l'écran). */
export type CarTypeRouteParams = {
    vin: string;
    /** Image du constructeur, affichée tant qu'aucune image n'est enregistrée pour ce VIN (ajout de la voiture). */
    imageUrl: string;
    /** Clés de traduction. */
    titleKey: string;
    subTitleKey?: string;
    nextButtonTextKey?: string;
    safeAreaEdges?: Edge[];
};
