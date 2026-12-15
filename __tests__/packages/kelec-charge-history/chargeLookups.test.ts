import Charge from "../../../src/packages/kelec-charge-history/models/Charge";
import ChargeCostOverrides from "../../../src/packages/kelec-charge-history/models/ChargeCostOverrides";
import ChargeEdits from "../../../src/packages/kelec-charge-history/models/ChargeEdits";
import { createMileageLookup } from "../../../src/packages/kelec-charge-history/services/mileageAtStart";

const date = (ms: number) => new Date(Date.UTC(2025, 0, 1) + ms).toISOString();
const charge = (ms: number, end = ms + 100) => new Charge(date(ms), date(end));

test('overlapping windows keep the first stored match, including exactly 5000 ms', () => {
    const prices = new ChargeCostOverrides().with(charge(9999), 10).with(charge(0), 20);
    expect(prices.get(charge(4999))).toBe(10);
    expect(prices.get(charge(4998))).toBe(20);
    expect(prices.get(charge(14999))).toBe(10);
    expect(prices.get(charge(15000))).toBeNull();
    expect(prices.without(charge(4999)).get(charge(4999))).toBe(20);
});

test('bulk import preserves local values, first imported matches and the original arrays', () => {
    const costs = new ChargeCostOverrides().with(charge(0), 0);
    const edits = new ChargeEdits().with(charge(0), { mileageAtStart: 0 });
    const rows = [5000, 5001, 10001, 10002].map((ms, i) => ({
        charge: charge(ms), amount: i + 1, correction: { mileageAtStart: i + 1 },
    }));
    expect(costs.withMissing(rows).toJSON().map(row => row.amount)).toEqual([0, 2, 4]);
    expect(edits.withMissing(rows).toJSON().map(row => row.mileageAtStart)).toEqual([0, 2, 4]);
    expect(costs.toJSON()).toHaveLength(1);
    expect(edits.toJSON()).toHaveLength(1);
    expect(edits.withMissing([{ charge: charge(9999), correction: {} }]).toJSON()).toEqual(edits.toJSON());
});

const log = (ms: number, mileage: number) => ({ timestamp: date(ms), mileage });

test('mileage uses the first reading at or after start and the last before start', () => {
    const lookup = createMileageLookup([log(0, 10), log(1000, 10), log(1000, 11), log(2000, 20)]);
    expect(lookup(charge(-1))).toBeNull();
    expect(lookup(charge(1))).toEqual([10, false]);
    expect(lookup(charge(1000))).toEqual([10, false]);
    expect(lookup(charge(1001))).toEqual([20, true]);
    expect(lookup(charge(1900))).toEqual([20, false]);
    expect(lookup(charge(2001))).toBeNull();
    expect(createMileageLookup([])(charge(1))).toBeNull();
});

test('out-of-order readings retain source order for both matches', () => {
    const lookup = createMileageLookup([log(0, 10), log(3000, 30), log(2000, 20), log(1000, 30)]);
    expect(lookup(charge(1500))).toEqual([30, false]);
});

test('invalid timestamps are skipped when looking for the previous mileage', () => {
    const lookup = createMileageLookup([log(0, 10), { timestamp: 'invalid', mileage: 99 }, log(2000, 10)]);
    expect(lookup(charge(1000))).toEqual([10, false]);
});
