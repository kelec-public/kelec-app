import { isSameLayout } from "../../../src/packages/kelec-charge-history/services/sameLayout";

test('isSameLayout ignores the order of the keys and of the hidden items, not the order of the items', () => {
    const layout = { order: ['a', 'b'], hidden: ['a', 'b'], sizes: { a: 'small', b: 'large' } };
    expect(isSameLayout(layout, { sizes: { b: 'large', a: 'small' }, hidden: ['b', 'a'], order: ['a', 'b'] })).toBe(true);
    expect(isSameLayout(layout, { ...layout, order: ['b', 'a'] })).toBe(false);
    expect(isSameLayout(layout, { ...layout, hidden: ['a'] })).toBe(false);
    expect(isSameLayout(layout, { ...layout, sizes: { a: 'small', b: 'small' } })).toBe(false);
});
