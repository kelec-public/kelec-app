// Identifiants renvoyés par l'API Kamereon (Renault / Dacia / Alpine), regroupés ici pour ne pas les disperser dans les features.

/**
 * Codes modèle Kamereon (`vehicleDetails.model.code` de la liste des véhicules).
 * Correspondances tirées de renault-api (`kamereon/models.py`) et de vraies réponses `/connected-vehicles`.
 */
export const RenaultModelCode = {
    /** Dacia Spring 1re génération. */
    DACIA_SPRING: 'XBG1VE',
    /** Dacia Spring MY25. */
    DACIA_SPRING_MY25: 'XBG2VE',
} as const;

/** `featureId` de `connectedStatus.applicableFeatures` (liste des véhicules). */
export const RenaultFeatureId = {
    /** La voiture remonte sa limite de charge (`socTarget`, endpoint `soc-levels`). */
    SOC_TARGET: 3001,
} as const;
