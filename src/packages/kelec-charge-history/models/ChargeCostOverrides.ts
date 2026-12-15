import ChargeStartIndex from "./ChargeStartIndex";
import Charge from "./Charge";

/** Forme stockée : un prix saisi à la main par charge, repérée par son début. */
export type ChargeCostOverrideJSON = {
    chargeStartDate: string;
    amount: number;
};

/**
 * Prix saisis à la main (charge payée ailleurs qu'à la maison…), dans la devise des tarifs.
 * Une charge est retrouvée par son début, à 5 secondes près : l'API peut renvoyer une même charge avec une seconde d'écart.
 */
class ChargeCostOverrides {
    private readonly index: ChargeStartIndex<ChargeCostOverrideJSON>;

    constructor(private readonly entries: ChargeCostOverrideJSON[] = []) {
        this.index = new ChargeStartIndex(entries);
    }

    static fromJSON(json: ChargeCostOverrideJSON[] | null): ChargeCostOverrides {
        return new ChargeCostOverrides(json ?? []);
    }

    toJSON(): ChargeCostOverrideJSON[] {
        return this.entries;
    }

    isEmpty(): boolean {
        return this.entries.length === 0;
    }

    /** Prix saisi pour cette charge, ou `null`. */
    get(charge: Charge): number | null {
        return this.index.find(charge)?.amount ?? null;
    }

    /** Copie avec le prix de cette charge (remplace un éventuel prix déjà saisi). */
    with(charge: Charge, amount: number): ChargeCostOverrides {
        return new ChargeCostOverrides([
            ...this.otherEntries(charge),
            { chargeStartDate: charge.getStartDate().toISOString(), amount },
        ]);
    }

    /** Copie sans prix saisi pour cette charge : elle revient au tarif. */
    without(charge: Charge): ChargeCostOverrides {
        return new ChargeCostOverrides(this.otherEntries(charge));
    }

    private otherEntries(charge: Charge) {
        const found = this.index.find(charge);
        return this.entries.filter(entry => entry !== found);
    }

    /** Import en une copie : priorité aux prix locaux puis au premier du fichier. */
    withMissing(costs: { charge: Charge; amount: number }[]): ChargeCostOverrides {
        const next = new ChargeCostOverrides([...this.entries]);
        for (const { charge, amount } of costs) {
            if (next.get(charge) !== null) continue;
            const entry = { chargeStartDate: charge.getStartDate().toISOString(), amount };
            next.entries.push(entry);
            next.index.add(entry);
        }
        return next;
    }
}

export default ChargeCostOverrides;
