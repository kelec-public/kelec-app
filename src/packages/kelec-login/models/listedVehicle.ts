import { CarMaker } from "../../../lib/clients/accounts/account";
import { RenaultConnectedStatus } from "../../../lib/clients/carMakers/renaultClient";
import CarModel from "../../../lib/clients/cars/carModel";

/** Une voiture proposée à l'étape 3, avec les données à enregistrer si elle est ajoutée. */
export type ListedVehicle = {
    car: CarModel;
    /** Renault uniquement, absent si l'API ne le renvoie pas. */
    connectedStatus?: RenaultConnectedStatus;
    /** Renault uniquement : code modèle Kamereon (`vehicleDetails.model.code`), absent si l'API ne le renvoie pas. */
    modelCode?: string;
};

export type PairingStatus = 'paired' | 'notPaired';

/** Constructeurs dont la liste des véhicules renvoie un `connectedStatus`. */
const MAKERS_WITH_CONNECTED_STATUS = new Set<CarMaker>([CarMaker.RENAULT, CarMaker.DACIA, CarMaker.ALPINE]);

/**
 * Appairage affiché sur la carte de l'étape 3 : `paired` si l'API dit `connected: true`, `notPaired` sinon
 * (pas de `connectedStatus`, ou `connected` faux). undefined pour les autres constructeurs (rien à afficher).
 */
export function pairingStatus({ car, connectedStatus }: ListedVehicle): PairingStatus | undefined {
    if (!MAKERS_WITH_CONNECTED_STATUS.has(car.getCarmaker())) return undefined;
    return connectedStatus?.connected === true ? 'paired' : 'notPaired';
}

/** `featureId` de la liste des véhicules : la voiture remonte sa limite de charge (`socTarget`). */
const SOC_TARGET_FEATURE_ID = 3001;

/**
 * Ce que la liste des véhicules dit de la limite de charge réglée dans la voiture :
 * - `supported` : `featureId` 3001 activé ;
 * - `unsupported` : `applicableFeatures` présent, sans 3001 activé ;
 * - `unknown` : pas de `connectedStatus` ou pas d'`applicableFeatures` (le bloc disparaît parfois de la réponse) ;
 * - undefined : constructeur sans `connectedStatus`.
 */
export type ChargingLimitSupport = 'supported' | 'unsupported' | 'unknown';

export function chargingLimitSupport({ car, connectedStatus }: ListedVehicle): ChargingLimitSupport | undefined {
    if (!MAKERS_WITH_CONNECTED_STATUS.has(car.getCarmaker())) return undefined;
    const features = connectedStatus?.applicableFeatures;
    if (!Array.isArray(features)) return 'unknown';
    const activated = features.some(feature => feature.featureId === SOC_TARGET_FEATURE_ID && feature.status === 'ACTIVATED');
    return activated ? 'supported' : 'unsupported';
}
