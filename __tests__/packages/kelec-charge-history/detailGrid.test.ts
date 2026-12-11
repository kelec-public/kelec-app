import { DEFAULT_DETAIL_ORDER } from "../../../src/packages/kelec-charge-history/models/ChargeDetailLayout";
import {
    dropIndex, gridRects, hiddenCards, hideCard, isDefaultLayout, moveCard, normalizeLayout, packGrid, showCard, visibleCards,
} from "../../../src/packages/kelec-charge-history/services/detailGrid";

describe('detail grid', () => {
    test('small cards take one column, large ones the whole row; a small card fills the gap before a large one', () => {
        expect(packGrid(['levels', 'duration', 'energy', 'power', 'price'])).toEqual([
            { id: 'levels', row: 0, column: 0, span: 2 },
            { id: 'duration', row: 1, column: 0, span: 1 },
            { id: 'energy', row: 1, column: 1, span: 1 },
            { id: 'power', row: 2, column: 0, span: 1 },
            { id: 'price', row: 3, column: 0, span: 2 },
        ]);
        // une petite carte après une grande remonte dans la place libre à côté de la petite d'avant
        expect(packGrid(['duration', 'price', 'energy']).map(slot => [slot.id, slot.row, slot.column])).toEqual([
            ['duration', 0, 0], ['price', 1, 0], ['energy', 0, 1],
        ]);
    });

    test('positions: column width from the grid, row height from its tallest card', () => {
        const { rects, height } = gridRects(packGrid(['levels', 'duration', 'energy']), { levels: 100, duration: 50, energy: 70 }, 210, 10);
        expect(rects.levels).toEqual({ x: 0, y: 0, width: 210, height: 100 });
        expect(rects.duration).toEqual({ x: 0, y: 110, width: 100, height: 50 });
        expect(rects.energy).toEqual({ x: 110, y: 110, width: 100, height: 70 });
        expect(height).toBe(180);
    });

    test('moving a card keeps the place of the hidden or missing cards in the full order', () => {
        const order = ['levels', 'duration', 'energy', 'v2gCharged', 'price'] as const;
        const visible = ['levels', 'duration', 'energy', 'price'] as const;
        expect(moveCard([...order], [...visible], 'price', 0)).toEqual(['price', 'levels', 'duration', 'v2gCharged', 'energy']);
    });

    test('the drop place is the one whose centre is closest to the dragged card', () => {
        const heights = { levels: 100, duration: 50, energy: 50, price: 100 };
        const visible = ['levels', 'duration', 'energy', 'price'] as const;
        // carte « price » lâchée tout en haut : elle prend la première place
        expect(dropIndex([...visible], 'price', { x: 105, y: 20 }, heights, 210, 10)).toBe(0);
        // « duration » lâchée à droite de sa ligne : elle passe après « energy »
        expect(dropIndex([...visible], 'duration', { x: 160, y: 135 }, heights, 210, 10)).toBe(2);
    });

    test('hidden cards are left out, and proposed again only if the charge has them', () => {
        const layout = hideCard(hideCard(normalizeLayout(null), 'power'), 'v2gBalance');
        const available = ['levels', 'duration', 'energy', 'power', 'price'] as const;
        expect(visibleCards(layout, [...available])).toEqual(['levels', 'duration', 'energy', 'price']);
        expect(hiddenCards(layout, [...available])).toEqual(['power']);
        expect(visibleCards(showCard(layout, 'power'), [...available])).toContain('power');
    });

    test('a stored layout is cleaned up: unknown cards and duplicates removed, new cards added at the end', () => {
        expect(normalizeLayout({ order: ['price', 'unknown', 'price', 'levels'], hidden: ['power', 'nope'] })).toEqual({
            order: ['price', 'levels', ...DEFAULT_DETAIL_ORDER.filter(id => id !== 'price' && id !== 'levels')],
            hidden: ['power'],
        });
        expect(normalizeLayout('garbage').order).toEqual([...DEFAULT_DETAIL_ORDER]);
    });

    test('default layout: nothing hidden and the cards of this charge in the default order', () => {
        const available = ['levels', 'duration', 'energy', 'price'] as const;
        const order = [...DEFAULT_DETAIL_ORDER];
        expect(isDefaultLayout({ order, hidden: [] }, available)).toBe(true);
        expect(isDefaultLayout({ order, hidden: ['duration'] }, available)).toBe(false);
        expect(isDefaultLayout({ order: moveCard(order, [...available], 'price', 0), hidden: [] }, available)).toBe(false);
        // seules des cartes absentes de cette charge ont bougé : rien à réinitialiser ici
        const v2gFirst = ['v2gBalance', ...order.filter(id => id !== 'v2gBalance')];
        expect(isDefaultLayout({ order: v2gFirst, hidden: [] }, available)).toBe(true);
    });
});
