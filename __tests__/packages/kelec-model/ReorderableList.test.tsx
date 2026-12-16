import { reorderIndex } from "../../../src/packages/kelec-model/view/ReorderableList";

describe('reorderIndex', () => {
    const heights = [50, 50, 80, 50];

    test('stays in place until its edge passes the middle of a neighbour', () => {
        expect(reorderIndex(heights, 1, 0)).toBe(1);
        expect(reorderIndex(heights, 1, 39)).toBe(1);
        expect(reorderIndex(heights, 1, 41)).toBe(2);
        expect(reorderIndex(heights, 1, -24)).toBe(1);
        expect(reorderIndex(heights, 1, -26)).toBe(0);
    });

    test('passes several rows, and stops at the ends', () => {
        expect(reorderIndex(heights, 0, 50 + 80 + 26)).toBe(3);
        expect(reorderIndex(heights, 0, 1000)).toBe(3);
        expect(reorderIndex(heights, 3, -1000)).toBe(0);
    });
});
