import Charge from "../../../src/packages/kelec-charge-history/models/Charge";
import { buildSummaryStats, chargesOfPeriod } from "../../../src/packages/kelec-charge-history/services/chargesSummaryStats";

// début, durée (min), niveaux, kWh
const charge = (start: string, minutes: number, from: number, to: number, kwh: number, isV2G = false) => {
    const end = new Date(new Date(start).getTime() + minutes * 60_000).toISOString();
    return new Charge(start, end, minutes, from, to, kwh, 'ok', false, [], undefined, undefined, isV2G ? 3 : undefined, isV2G);
};

// 2 h à 7 kW (AC), 30 min à 50 kW (DC), une session V2G
const ac = charge('2025-01-01T20:00:00', 120, 20, 80, 14);
const dc = charge('2025-02-01T12:00:00', 30, 10, 60, 25);
const v2g = charge('2025-03-01T20:00:00', 60, 50, 40, 2, true);
const old = charge('2024-12-01T20:00:00', 60, 30, 50, 7);

describe('summary stats', () => {
    test('charges of the period: the year they start in, or all of them', () => {
        expect(chargesOfPeriod([ac, old], 2025)).toEqual([ac]);
        expect(chargesOfPeriod([ac, old], 'all')).toEqual([ac, old]);
    });

    test('AC / DC split and averages per charge, without the V2G sessions', () => {
        const stats = buildSummaryStats([ac, dc, v2g], null, 26);
        expect(stats.acDc).toEqual({ ac: 1, dc: 1 });
        expect(stats.averageEnergy).toBeCloseTo(19.5);
        expect(stats.averageMinutes).toBe(75);
        // 39 kWh en 2 h 30
        expect(stats.averagePower).toBeCloseTo(15.6);
        expect(stats.averageLevelDelta).toBe(55);
        // pas de tarif : pas de coût
        expect(stats.cost).toBeNull();
        expect(stats.kwhPrice).toBeNull();
    });

    test('total cost, charges without a price, average price of the kWh and its extremes', () => {
        const costOf = (item: Charge) => item === ac ? 2.8 : item === v2g ? 1 : null;
        const stats = buildSummaryStats([ac, dc, v2g], costOf, 26);
        // la session V2G ne compte pas ; la charge DC n'a pas de prix
        expect(stats.cost).toEqual({ total: 2.8, missing: 1 });
        expect(stats.kwhPrice!.average).toBeCloseTo(0.2);
        expect(stats.kwhPrice!.min).toBeCloseTo(0.2);

        const both = buildSummaryStats([ac, dc], item => item === ac ? 2.8 : 10, 26);
        expect(both.cost).toEqual({ total: 12.8, missing: 0 });
        expect(both.kwhPrice!.average).toBeCloseTo(12.8 / 39);
        expect(both.kwhPrice!.max).toBeCloseTo(0.4);
    });

    test('no charge: no average, a dash in the blocks', () => {
        const stats = buildSummaryStats([], null, 26);
        expect(stats.averageEnergy).toBeNull();
        expect(stats.averagePower).toBeNull();
        expect(stats.acDc).toEqual({ ac: 0, dc: 0 });
    });
});
