import { VinStorage } from "../../kelec-storage/vinStorage";

const KEY = 'modelCode';

/**
 * Code modèle Kamereon d'une voiture Renault / Dacia / Alpine (`vehicleDetails.model.code` de la liste des véhicules,
 * ex. `XBG1VE`). Il dit quelles commandes la voiture accepte (ex. pause / reprise de la charge).
 * Enregistré à l'ajout de la voiture, puis à chaque rafraîchissement du `connectedStatus` (`refreshConnectedStatus`),
 * qui le rattrape aussi pour les voitures ajoutées avant.
 */
export const CarModelCodeRepository = {
    /** null si inconnu (autre constructeur, pas encore récupéré, ou absent de la réponse). */
    async get(vin: string): Promise<string | null> {
        return VinStorage.getString(vin, KEY);
    },

    async save(vin: string, modelCode: string): Promise<void> {
        await VinStorage.setString(vin, KEY, modelCode);
    },
};
