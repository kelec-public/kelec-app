import Charge from "./Charge";

const TOLERANCE_MS = 5000;

type Match<T> = { start: number; order: number; entry: T };

/**
 * Prix et corrections : à la différence de KnownChargeStarts, on compare à la
 * milliseconde près. Seuls le bloc de 5 s du début et ses deux voisins comptent.
 * Si deux entrées conviennent, la première enregistrée l'emporte comme avec find.
 */
export default class ChargeStartIndex<T extends { chargeStartDate: string }> {
    private readonly buckets = new Map<number, Match<T>[]>();
    private size = 0;

    constructor(entries: T[]) {
        for (const entry of entries) this.add(entry);
    }

    add(entry: T): void {
        const start = new Date(entry.chargeStartDate).getTime();
        const key = Math.floor(start / TOLERANCE_MS);
        const bucket = this.buckets.get(key) ?? [];
        bucket.push({ start, order: this.size++, entry });
        this.buckets.set(key, bucket);
    }

    find(charge: Charge): T | undefined {
        if (!this.size) return undefined;
        const start = charge.getStartDate().getTime();
        const key = Math.floor(start / TOLERANCE_MS);
        let first: Match<T> | undefined;
        for (let offset = -1; offset <= 1; offset++) {
            const bucket = this.buckets.get(key + offset);
            if (!bucket) continue;
            for (const match of bucket) {
                if (Math.abs(match.start - start) <= TOLERANCE_MS && (!first || match.order < first.order)) {
                    first = match;
                }
            }
        }
        return first?.entry;
    }
}
