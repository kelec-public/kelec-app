import { STAT_SEPARATOR_SPACE, statsFitOnOneLine } from "../../../src/packages/kelec-charge-history/services/statsRow";

describe('charge card stats row', () => {
    test('the stats fit when their widths and the separators fit in the row', () => {
        const row = 100 + 3 * STAT_SEPARATOR_SPACE;
        expect(statsFitOnOneLine([25, 25, 25, 25], row)).toBe(true);
        expect(statsFitOnOneLine([25, 25, 25, 26], row)).toBe(false);
    });

    test('nothing measured yet: one line', () => {
        expect(statsFitOnOneLine([500, undefined], 100)).toBe(true);
        expect(statsFitOnOneLine([500, 500], 0)).toBe(true);
    });
});
