import { computeCost, computeCostBreakdown } from "../../../src/packages/kelec-charge-cost/services/chargeCost";
import { FlatTariff, OffPeakSlot, PeakOffPeakTariff, Tariff } from "../../../src/packages/kelec-charge-cost/models/Tariff";

// jest.config.js : TZ = Europe/Paris. Les dates ci-dessous sont en heure locale.
const local = (iso: string) => new Date(iso);

const flat = (pricePerKwh: number, validFrom: string | null = null, id = 'flat'): FlatTariff =>
    ({ id, validFrom, kind: 'flat', pricePerKwh });

const peakOffPeak = (slots: [string, string][], validFrom: string | null = null, id = 'hphc'): PeakOffPeakTariff => ({
    id, validFrom, kind: 'peakOffPeak', peakPrice: 0.3, offPeakPrice: 0.2,
    offPeakSlots: slots.map(([start, end]) => ({ start, end })),
});

const cost = (start: string, end: string, kwh: number, tariffs: Tariff[]) =>
    computeCost(local(start), local(end), kwh, tariffs);

describe("computeCost", () => {
    test("no tariff: no cost", () => {
        expect(cost("2026-03-01T10:00", "2026-03-01T12:00", 10, [])).toBeNull();
    });

    test("flat rate", () => {
        expect(cost("2026-03-01T10:00", "2026-03-01T12:00", 10, [flat(0.25)])).toBeCloseTo(2.5);
    });

    test("charging losses are paid on top of the energy received by the battery", () => {
        expect(computeCost(local("2026-03-01T10:00"), local("2026-03-01T12:00"), 10, [flat(0.25)], 10)).toBeCloseTo(2.75);
        // 20:00 → 00:00 : 2 h pleines puis 2 h creuses, + 20 %
        const tariff = peakOffPeak([["22:00", "06:00"]]);
        expect(computeCost(local("2026-03-01T20:00"), local("2026-03-02T00:00"), 8, [tariff], 20)).toBeCloseTo((4 * 0.3 + 4 * 0.2) * 1.2);
        // charge sans durée : au prix du début, pertes comprises
        expect(computeCost(local("2026-03-01T10:00"), local("2026-03-01T10:00"), 10, [flat(0.25)], 10)).toBeCloseTo(2.75);
        expect(computeCost(local("2026-03-01T10:00"), local("2026-03-01T12:00"), 10, [], 10)).toBeNull();
    });

    test("entirely in off-peak hours, with a slot crossing midnight", () => {
        const tariff = peakOffPeak([["22:00", "06:00"]]);
        expect(cost("2026-03-01T23:00", "2026-03-02T05:00", 12, [tariff])).toBeCloseTo(12 * 0.2);
        // la plage de la veille couvre aussi le début de journée
        expect(cost("2026-03-02T01:00", "2026-03-02T03:00", 4, [tariff])).toBeCloseTo(4 * 0.2);
    });

    test("energy is split pro rata between peak and off-peak hours", () => {
        // 20:00 → 00:00 : 2 h pleines puis 2 h creuses
        const tariff = peakOffPeak([["22:00", "06:00"]]);
        expect(cost("2026-03-01T20:00", "2026-03-02T00:00", 8, [tariff])).toBeCloseTo(4 * 0.3 + 4 * 0.2);
    });

    test("several off-peak slots", () => {
        // 12:00 → 16:00 : 12:30-14:30 creuses (2 h), le reste pleines (2 h)
        const tariff = peakOffPeak([["22:00", "06:00"], ["12:30", "14:30"]]);
        expect(cost("2026-03-01T12:00", "2026-03-01T16:00", 8, [tariff])).toBeCloseTo(4 * 0.3 + 4 * 0.2);
    });

    test("overlapping slots are counted once", () => {
        const tariff = peakOffPeak([["22:00", "06:00"], ["23:00", "02:00"]]);
        expect(cost("2026-03-01T20:00", "2026-03-02T00:00", 8, [tariff])).toBeCloseTo(4 * 0.3 + 4 * 0.2);
    });

    test("a charge over several days", () => {
        // 48 h : 16 h creuses (2 × 8 h), 32 h pleines
        const tariff = peakOffPeak([["22:00", "06:00"]]);
        expect(cost("2026-03-01T12:00", "2026-03-03T12:00", 48, [tariff])).toBeCloseTo(16 * 0.2 + 32 * 0.3);
    });

    test("daylight saving time: the night of the change lasts 7 h", () => {
        // 29 mars 2026, Europe/Paris : 02:00 → 03:00. 22:00 → 06:00 ne dure que 7 h.
        const tariff = peakOffPeak([["22:00", "06:00"]]);
        expect(cost("2026-03-28T22:00", "2026-03-29T06:00", 7, [tariff])).toBeCloseTo(7 * 0.2);
    });

    test("each charge uses the tariff valid at that time", () => {
        const tariffs = [flat(0.2, null, 'old'), flat(0.3, "2027-02-01", 'new')];
        expect(cost("2027-01-15T10:00", "2027-01-15T12:00", 10, tariffs)).toBeCloseTo(2);
        expect(cost("2027-02-15T10:00", "2027-02-15T12:00", 10, tariffs)).toBeCloseTo(3);
    });

    test("the first tariff applies to every older charge", () => {
        expect(cost("2020-06-01T10:00", "2020-06-01T12:00", 10, [flat(0.2, null)])).toBeCloseTo(2);
    });

    test("a charge across a tariff change is split pro rata", () => {
        // 1 h avant le 1er février, 5 h après
        const tariffs = [flat(0.2, null, 'old'), peakOffPeak([["22:00", "06:00"]], "2027-02-01", 'new')];
        expect(cost("2027-01-31T23:00", "2027-02-01T05:00", 6, tariffs)).toBeCloseTo(1 * 0.2 + 5 * 0.2);
    });

    test("the order of the stored tariffs does not matter", () => {
        const tariffs = [flat(0.3, "2027-02-01", 'new'), flat(0.2, null, 'old')];
        expect(cost("2027-01-15T10:00", "2027-01-15T12:00", 10, tariffs)).toBeCloseTo(2);
    });

    test("a charge without duration uses the price at its start", () => {
        const tariff = peakOffPeak([["22:00", "06:00"]]);
        expect(cost("2026-03-01T23:00", "2026-03-01T23:00", 5, [tariff])).toBeCloseTo(5 * 0.2);
        expect(cost("2026-03-01T12:00", "2026-03-01T12:00", 5, [tariff])).toBeCloseTo(5 * 0.3);
    });

    describe("off-peak hours depending on the day", () => {
        // 2026-03-06 : vendredi, 03-07 : samedi, 03-08 : dimanche, 03-09 : lundi
        const withSlots = (offPeakSlots: OffPeakSlot[]): PeakOffPeakTariff =>
            ({ id: 'days', validFrom: null, kind: 'peakOffPeak', peakPrice: 0.3, offPeakPrice: 0.2, offPeakSlots });
        const weekNights: OffPeakSlot = { start: '22:00', end: '06:00', days: [1, 2, 3, 4, 5] };

        test("a slot only counts on its days", () => {
            const tariff = withSlots([weekNights]);
            expect(cost("2026-03-05T23:00", "2026-03-06T01:00", 2, [tariff])).toBeCloseTo(2 * 0.2);
            expect(cost("2026-03-07T23:00", "2026-03-08T01:00", 2, [tariff])).toBeCloseTo(2 * 0.3);
        });

        test("a slot over midnight ends the next morning, on a day it does not start", () => {
            const tariff = withSlots([weekNights]);
            // vendredi soir → samedi matin : creuses
            expect(cost("2026-03-06T23:00", "2026-03-07T05:00", 6, [tariff])).toBeCloseTo(6 * 0.2);
            // dimanche soir → lundi matin : pas de plage le dimanche
            expect(cost("2026-03-08T23:00", "2026-03-09T05:00", 6, [tariff])).toBeCloseTo(6 * 0.3);
        });

        test("whole weekend off-peak, week nights off-peak", () => {
            const weekend: OffPeakSlot[] = [
                { start: '00:00', end: '12:00', days: [6, 0] },
                { start: '12:00', end: '00:00', days: [6, 0] },
            ];
            const tariff = withSlots([weekNights, ...weekend]);
            // samedi 08:00 → dimanche 20:00 : 36 h creuses
            expect(cost("2026-03-07T08:00", "2026-03-08T20:00", 36, [tariff])).toBeCloseTo(36 * 0.2);
            // lundi 04:00 → 10:00 : rien depuis dimanche (pas de plage de nuit le dimanche), 6 h pleines
            expect(cost("2026-03-09T04:00", "2026-03-09T10:00", 6, [tariff])).toBeCloseTo(6 * 0.3);
            // vendredi 20:00 → samedi 02:00 : 2 h pleines puis 4 h creuses
            expect(cost("2026-03-06T20:00", "2026-03-07T02:00", 6, [tariff])).toBeCloseTo(2 * 0.3 + 4 * 0.2);
        });

        test("a charge without duration uses the price of its day", () => {
            const tariff = withSlots([weekNights]);
            expect(cost("2026-03-06T23:00", "2026-03-06T23:00", 5, [tariff])).toBeCloseTo(5 * 0.2);
            expect(cost("2026-03-07T23:00", "2026-03-07T23:00", 5, [tariff])).toBeCloseTo(5 * 0.3);
        });
    });
});

describe("computeCostBreakdown", () => {
    test("no tariff: no breakdown", () => {
        expect(computeCostBreakdown(local("2026-03-01T10:00"), local("2026-03-01T12:00"), 10, [])).toBeNull();
    });

    test("peak and off-peak parts, with the losses on the cost only", () => {
        // 20:00 → 00:00 : 2 h pleines puis 2 h creuses, + 20 %
        const parts = computeCostBreakdown(local("2026-03-01T20:00"), local("2026-03-02T00:00"), 8, [peakOffPeak([["22:00", "06:00"]])], 20)!;
        expect(parts.map(part => part.kind)).toEqual(['peak', 'offPeak']);
        expect(parts[0].kwh).toBeCloseTo(4);
        expect(parts[0].cost).toBeCloseTo(4 * 0.3 * 1.2);
        expect(parts[1].kwh).toBeCloseTo(4);
        expect(parts[1].cost).toBeCloseTo(4 * 0.2 * 1.2);
    });

    test("parts of the same kind are added up across a tariff change", () => {
        // 22:00 → 02:00, le tarif change à minuit : 2 h à 0,2 puis 2 h à 0,3
        const parts = computeCostBreakdown(local("2026-02-28T22:00"), local("2026-03-01T02:00"), 8, [flat(0.2), flat(0.3, "2026-03-01", "next")])!;
        expect(parts).toHaveLength(1);
        expect(parts[0].kind).toBe('flat');
        expect(parts[0].kwh).toBeCloseTo(8);
        expect(parts[0].cost).toBeCloseTo(4 * 0.2 + 4 * 0.3);
    });

    test("a part without energy is left out", () => {
        const parts = computeCostBreakdown(local("2026-03-01T23:00"), local("2026-03-02T05:00"), 12, [peakOffPeak([["22:00", "06:00"]])])!;
        expect(parts.map(part => part.kind)).toEqual(['offPeak']);
    });
});

describe("super off-peak hours", () => {
    const tariff: PeakOffPeakTariff = {
        ...peakOffPeak([['22:00', '06:00']]),
        superOffPeak: { price: 0.1, slots: [{ start: '02:00', end: '06:00' }] },
    };

    test("nested slots split energy once, with losses on each cost", () => {
        const start = local("2026-03-01T20:00");
        const end = local("2026-03-02T06:00");
        const parts = computeCostBreakdown(start, end, 20, [tariff], 10)!;
        expect(parts.map(part => part.kind)).toEqual(['peak', 'offPeak', 'superOffPeak']);
        expect(parts[0].kwh).toBeCloseTo(4);
        expect(parts[1].kwh).toBeCloseTo(8);
        expect(parts[2].kwh).toBeCloseTo(8);
        expect(parts[0].cost).toBeCloseTo(4 * 0.3 * 1.1);
        expect(parts[1].cost).toBeCloseTo(8 * 0.2 * 1.1);
        expect(parts[2].cost).toBeCloseTo(8 * 0.1 * 1.1);
        expect(computeCost(start, end, 20, [tariff], 10)).toBeCloseTo(3.96);
    });

    test("overlapping Friday slots can extend beyond off-peak and into Saturday", () => {
        const friday: PeakOffPeakTariff = {
            ...tariff,
            superOffPeak: { price: 0, slots: [
                { start: '21:00', end: '01:00', days: [5] },
                { start: '23:30', end: '02:00', days: [5] },
            ] },
        };
        expect(cost("2026-03-06T20:00", "2026-03-07T04:00", 8, [friday])).toBeCloseTo(0.3 + 2 * 0.2);
        expect(cost("2026-03-07T20:00", "2026-03-08T04:00", 8, [friday])).toBeCloseTo(2 * 0.3 + 6 * 0.2);
        expect(cost("2026-03-07T01:00", "2026-03-07T01:00", 5, [friday])).toBe(0);
        expect(cost("2026-03-07T02:00", "2026-03-07T02:00", 5, [friday])).toBeCloseTo(1);
    });

    test("a tariff change at midnight only applies to the remaining energy", () => {
        const next = { ...tariff, validFrom: '2026-03-02' };
        expect(cost("2026-03-01T23:00", "2026-03-02T04:00", 5, [flat(0.5), next])).toBeCloseTo(0.5 + 2 * 0.2 + 2 * 0.1);
    });

    test("both daylight saving transitions use elapsed time", () => {
        expect(cost("2026-03-28T22:00", "2026-03-29T06:00", 7, [tariff])).toBeCloseTo(4 * 0.2 + 3 * 0.1);
        expect(cost("2026-10-24T22:00", "2026-10-25T06:00", 9, [tariff])).toBeCloseTo(4 * 0.2 + 5 * 0.1);
    });
});
