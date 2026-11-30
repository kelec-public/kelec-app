import { CarMaker } from "../../../lib/clients/accounts/account";
import { RenaultConnectedStatus } from "../../../lib/clients/carMakers/renaultClient";
import CarModel from "../../../lib/clients/cars/carModel";

/** Une voiture proposée à l'étape 3, avec les données à enregistrer si elle est ajoutée. */
export type ListedVehicle = {
    car: CarModel;
    /** Renault uniquement, absent si l'API ne le renvoie pas. */
    connectedStatus?: RenaultConnectedStatus;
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
