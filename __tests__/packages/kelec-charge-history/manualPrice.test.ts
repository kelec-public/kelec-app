import { convertManualInput, manualTotal, pricePerKwh } from "../../../src/packages/kelec-charge-history/services/manualPrice";

describe("manual price", () => {
    test("the total is the amount, or the price per kWh times the energy", () => {
        expect(manualTotal(3.5, 'total', 20)).toBe(3.5);
        expect(manualTotal(0.4, 'perKwh', 20)).toBeCloseTo(8);
        expect(manualTotal(null, 'total', 20)).toBeNull();
        // pas de prix au kWh sans énergie
        expect(manualTotal(0.4, 'perKwh', 0)).toBeNull();
    });

    test("price per kWh of an amount", () => {
        expect(pricePerKwh(8, 20)).toBeCloseTo(0.4);
        expect(pricePerKwh(null, 20)).toBeNull();
        expect(pricePerKwh(8, 0)).toBeNull();
    });

    test("the input is converted when the unit changes", () => {
        expect(convertManualInput(8, 'perKwh', 32.25)).toBe('0.2481');
        expect(convertManualInput(12.9000001, 'total', 32.25)).toBe('12.9');
        expect(convertManualInput(null, 'total', 32.25)).toBe('');
    });
});
