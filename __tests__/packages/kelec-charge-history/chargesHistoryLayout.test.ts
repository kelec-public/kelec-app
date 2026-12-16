import { CHARGE_ITEMS, SUMMARY_ITEMS, defaultChargesHistoryLayout } from "../../../src/packages/kelec-charge-history/models/ChargesHistoryLayout";
import { chargeCardRows, normalizeChargesHistoryLayout } from "../../../src/packages/kelec-charge-history/services/chargesHistoryLayout";
import { isDefaultItems, moveItem, normalizeItems, setItemVisible, visibleItems } from "../../../src/packages/kelec-charge-history/services/itemsLayout";

describe('normalizeItems', () => {
    test('nothing stored: default order, nothing hidden', () => {
        expect(normalizeItems(null, SUMMARY_ITEMS)).toEqual({ order: [...SUMMARY_ITEMS], hidden: [] });
    });

    test('unknown ids and duplicates are dropped, missing ids go back after their default neighbour', () => {
        const stored = { order: ['energy', 'chart', 'unknown', 'energy'], hidden: ['count', 'nope', 'count'] };
        // count (après chart par défaut) et time (après count) reviennent après chart
        expect(normalizeItems(stored, SUMMARY_ITEMS)).toEqual({ order: ['energy', 'chart', 'count', 'time'], hidden: ['count'] });
    });

    test('a missing first item goes back at the top', () => {
        expect(normalizeItems({ order: ['time', 'energy', 'count'] }, SUMMARY_ITEMS).order).toEqual(['chart', 'time', 'energy', 'count']);
    });
});

describe('items actions', () => {
    const layout = { order: ['a', 'b', 'c', 'd'], hidden: ['b'] };

    test('visible items: not hidden, and available', () => {
        expect(visibleItems(layout)).toEqual(['a', 'c', 'd']);
        expect(visibleItems(layout, ['a', 'b', 'd'])).toEqual(['a', 'd']);
    });

    test('moving among the shown items keeps the other items in place', () => {
        // « c » n'est pas proposé (ex. élément V2G sans session V2G) : il garde sa place
        expect(moveItem(layout.order, ['a', 'b', 'd'], 'd', 0)).toEqual(['d', 'a', 'c', 'b']);
        expect(moveItem(layout.order, layout.order, 'a', 10)).toEqual(['b', 'c', 'd', 'a']);
        expect(moveItem(layout.order, ['a'], 'z', 0)).toEqual(layout.order);
    });

    test('show and hide', () => {
        expect(setItemVisible(layout, 'b', true).hidden).toEqual([]);
        expect(setItemVisible(layout, 'a', false).hidden).toEqual(['b', 'a']);
        expect(setItemVisible(layout, 'b', false).hidden).toEqual(['b']);
    });

    test('default: shown items in their default order, none hidden', () => {
        const all = ['a', 'b', 'c', 'd'];
        expect(isDefaultItems({ order: all, hidden: [] }, all)).toBe(true);
        expect(isDefaultItems(layout, all)).toBe(false);
        // seuls les éléments proposés comptent
        expect(isDefaultItems({ order: ['a', 'c', 'b', 'd'], hidden: ['c'] }, all, ['a', 'b', 'd'])).toBe(true);
    });
});

describe('normalizeChargesHistoryLayout', () => {
    test('invalid values fall back to their default', () => {
        expect(normalizeChargesHistoryLayout(undefined)).toEqual(defaultChargesHistoryLayout());
        expect(normalizeChargesHistoryLayout({ showSummary: 'yes', monthContent: { showDays: false }, charge: { showRing: false } }))
            .toEqual({
                ...defaultChargesHistoryLayout(),
                monthContent: { showDays: false, showToggle: true },
                charge: { order: [...CHARGE_ITEMS], hidden: [], showRing: false },
            });
    });
});

describe('chargeCardRows', () => {
    test('default order: period, levels, one stats row, one info row', () => {
        expect(chargeCardRows(['period', 'levels', 'length', 'energy', 'levelDelta', 'power', 'cost', 'mileage'])).toEqual([
            { kind: 'period' },
            { kind: 'levels' },
            { kind: 'stats', items: ['length', 'energy', 'levelDelta', 'power'] },
            { kind: 'info', items: ['cost', 'mileage'] },
        ]);
    });

    test('stats split by another item make two rows', () => {
        expect(chargeCardRows(['length', 'period', 'energy', 'mileage', 'power'])).toEqual([
            { kind: 'stats', items: ['length'] },
            { kind: 'period' },
            { kind: 'stats', items: ['energy'] },
            { kind: 'info', items: ['mileage'] },
            { kind: 'stats', items: ['power'] },
        ]);
    });
});
