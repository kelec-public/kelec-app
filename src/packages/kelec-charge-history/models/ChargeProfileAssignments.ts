import ChargeStartIndex from "./ChargeStartIndex";
import Charge from "./Charge";

/** Forme stockée : le profil de recharge choisi pour une charge, repérée par son début. */
export type ChargeProfileAssignmentJSON = {
    chargeStartDate: string;
    profileId: string;
};

/**
 * Profils de recharge choisis à la main (domicile, extérieur…, voir kelec-charge-cost). Une charge sans profil choisi
 * (ou dont le profil a été supprimé) est au profil par défaut. Retrouvée par son début, à 5 secondes près, comme les prix saisis.
 */
class ChargeProfileAssignments {
    private readonly index: ChargeStartIndex<ChargeProfileAssignmentJSON>;

    constructor(private readonly entries: ChargeProfileAssignmentJSON[] = []) {
        this.index = new ChargeStartIndex(entries);
    }

    static fromJSON(json: ChargeProfileAssignmentJSON[] | null): ChargeProfileAssignments {
        return new ChargeProfileAssignments(json ?? []);
    }

    toJSON(): ChargeProfileAssignmentJSON[] {
        return this.entries;
    }

    /** Profil choisi pour cette charge, ou `null` (profil par défaut). */
    get(charge: Charge): string | null {
        return this.index.find(charge)?.profileId ?? null;
    }

    /** Copie avec le profil de cette charge ; `null` : retour au profil par défaut. */
    with(charge: Charge, profileId: string | null): ChargeProfileAssignments {
        const found = this.index.find(charge);
        const others = this.entries.filter(entry => entry !== found);
        return new ChargeProfileAssignments(profileId === null
            ? others
            : [...others, { chargeStartDate: charge.getStartDate().toISOString(), profileId }]);
    }
}

export default ChargeProfileAssignments;
