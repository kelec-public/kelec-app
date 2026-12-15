import { ChargeProfileAssignmentJSON } from "../../kelec-charge-cost";
import ChargeStartIndex from "./ChargeStartIndex";
import Charge from "./Charge";

/**
 * Profils de recharge choisis à la main (domicile, extérieur…, voir kelec-charge-cost), stockés par kelec-charge-cost.
 * Une charge sans profil choisi est au profil par défaut. Retrouvée par son début, à 5 secondes près, comme les prix saisis.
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

    /** Copie avec le profil de cette charge (remplace celui déjà choisi). */
    with(charge: Charge, profileId: string): ChargeProfileAssignments {
        const found = this.index.find(charge);
        return new ChargeProfileAssignments([
            ...this.entries.filter(entry => entry !== found),
            { chargeStartDate: charge.getStartDate().toISOString(), profileId },
        ]);
    }
}

export default ChargeProfileAssignments;
