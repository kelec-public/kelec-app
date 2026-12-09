import Charge from "../../../src/packages/kelec-charge-history/models/Charge";
import { buildYearSummary, getChargeYears, getChartScale, getMetricValue } from "../../../src/packages/kelec-charge-history/services/chargesYearSummary";

// start, end, durée (min), kWh
const charge = (start: string, end: string, duration: number, kwh: number) =>
    new Charge(start, end, duration, 20, 80, kwh, 'ok');

const jan1 = charge('2025-01-01T10:00:00', '2025-01-01T11:00:00', 60, 10.12);
const jan20 = charge('2025-01-20T10:00:00', '2025-01-20T10:30:00', 30, 5.05);
const mar3 = charge('2025-03-03T10:00:00', '2025-03-03T12:15:00', 135, 20);
const dec2024 = charge('2024-12-31T22:00:00', '2025-01-01T01:00:00', 180, 30);

describe('getChargeYears', () => {
    test('années distinctes, la plus récente en premier', () => {
        expect(getChargeYears([jan1, dec2024, mar3, jan20])).toEqual([2025, 2024]);
        expect(getChargeYears([])).toEqual([]);
    });
});

describe('buildYearSummary', () => {
    const summary = buildYearSummary([jan1, jan20, mar3, dec2024], 2025, new Date('2025-06-15T12:00:00'));

    test('totaux par mois : une charge compte pour le mois où elle commence', () => {
        expect(summary.months).toHaveLength(12);
        expect(summary.months[0]).toMatchObject({ count: 2, minutes: 90 });
        expect(summary.months[0].energy).toBeCloseTo(15.17);
        expect(summary.months[1]).toMatchObject({ count: 0, energy: 0, minutes: 0 });
        expect(summary.months[2]).toMatchObject({ count: 1, energy: 20, minutes: 135 });
    });

    test("totaux de l'année, sans les charges des autres années", () => {
        expect(summary.totalCount).toBe(3);
        expect(summary.totalMinutes).toBe(225);
        expect(summary.totalEnergy).toBe(35.2);
    });

    test('mois à venir', () => {
        expect(summary.months.map(month => month.isFuture)).toEqual([
            false, false, false, false, false, false, true, true, true, true, true, true,
        ]);
    });

    test('valeur tracée selon la donnée choisie (durée en heures)', () => {
        expect(getMetricValue(summary.months[2], 'count')).toBe(1);
        expect(getMetricValue(summary.months[2], 'energy')).toBe(20);
        expect(getMetricValue(summary.months[2], 'time')).toBe(2.25);
    });
});

describe('getChartScale', () => {
    test('graduations rondes qui contiennent la plus grande valeur', () => {
        expect(getChartScale(32)).toEqual({ step: 5, max: 35 });
        expect(getChartScale(30)).toEqual({ step: 5, max: 30 });
        expect(getChartScale(4)).toEqual({ step: 1, max: 4 });
        expect(getChartScale(450)).toEqual({ step: 100, max: 500 });
    });

    test('pas de 1 au minimum, même sans charge', () => {
        expect(getChartScale(0)).toEqual({ step: 1, max: 1 });
        expect(getChartScale(0.4)).toEqual({ step: 1, max: 1 });
    });
});
