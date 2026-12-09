import Charge from "../../../src/packages/kelec-charge-history/models/Charge";
import { buildAllYearsSummary, formatAxisValue, buildYearSummary, canShowAllYears, getChargeYears, getChartScale, getMetricValue } from "../../../src/packages/kelec-charge-history/services/chargesYearSummary";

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
        expect(summary.bars).toHaveLength(12);
        expect(summary.bars[0]).toMatchObject({ count: 2, minutes: 90 });
        expect(summary.bars[0].energy).toBeCloseTo(15.17);
        expect(summary.bars[1]).toMatchObject({ count: 0, energy: 0, minutes: 0 });
        expect(summary.bars[2]).toMatchObject({ count: 1, energy: 20, minutes: 135 });
    });

    test("totaux de l'année, sans les charges des autres années", () => {
        expect(summary.totalCount).toBe(3);
        expect(summary.totalMinutes).toBe(225);
        expect(summary.totalEnergy).toBe(35.2);
    });

    test('mois à venir', () => {
        expect(summary.bars.map(bar => bar.isFuture)).toEqual([
            false, false, false, false, false, false, true, true, true, true, true, true,
        ]);
    });

    test('valeur tracée selon la donnée choisie (durée en heures)', () => {
        expect(getMetricValue(summary.bars[2], 'count')).toBe(1);
        expect(getMetricValue(summary.bars[2], 'energy')).toBe(20);
        expect(getMetricValue(summary.bars[2], 'time')).toBe(2.25);
    });
});

describe('buildAllYearsSummary', () => {
    const jun2022 = charge('2022-06-10T10:00:00', '2022-06-10T11:00:00', 60, 12);

    test("une barre par année, de la première à la dernière, années sans charge comprises", () => {
        const summary = buildAllYearsSummary([jan1, jun2022, mar3, dec2024]);
        expect(summary.period).toBe('all');
        expect(summary.bars.map(bar => [bar.key, bar.count])).toEqual([[2022, 1], [2023, 0], [2024, 1], [2025, 2]]);
        expect(summary.bars.every(bar => !bar.isFuture)).toBe(true);
    });

    test("totaux de tout l'historique", () => {
        const summary = buildAllYearsSummary([jan1, jun2022, mar3, dec2024]);
        expect(summary.totalCount).toBe(4);
        expect(summary.totalMinutes).toBe(435);
        expect(summary.totalEnergy).toBe(72.1);
    });

    test("« depuis le début » : au moins deux années d'historique", () => {
        expect(canShowAllYears([2025])).toBe(false);
        expect(canShowAllYears([2025, 2023])).toBe(true);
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

describe('formatAxisValue', () => {
    test('abrégé en milliers à partir de 1000, au format de la langue', () => {
        expect(formatAxisValue(0, 'fr')).toBe('0');
        expect(formatAxisValue(500, 'fr')).toBe('500');
        expect(formatAxisValue(7000, 'fr')).toBe('7k');
        expect(formatAxisValue(1500, 'fr')).toBe('1,5k');
        expect(formatAxisValue(1500, 'en')).toBe('1.5k');
    });
});
