import {
    CHARGE_BLOCKS, CHARGE_CARD_PRESETS, SUMMARY_ITEMS, defaultChargesHistoryLayout,
} from "../../../src/packages/kelec-charge-history/models/ChargesHistoryLayout";
import { normalizeChargesHistoryLayout } from "../../../src/packages/kelec-charge-history/services/chargesHistoryLayout";
import {
    applyResize, cardBlocks, cardDropTarget, cardRects, cardRows, currentStep, isSameCard, resizeSteps, resizedStep, showsRing, steppedSize,
} from "../../../src/packages/kelec-charge-history/services/chargeCardGrid";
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
        expect(normalizeChargesHistoryLayout({ showSummary: 'yes', monthContent: { showDays: false } }))
            .toEqual({ ...defaultChargesHistoryLayout(), monthContent: { showDays: false, showToggle: true } });
    });

    test('charge card: only allowed sizes, known gauge style', () => {
        const card = normalizeChargesHistoryLayout({
            charge: { order: ['energy'], hidden: ['period'], sizes: { energy: 'large', period: 'small', cost: 'huge' }, gauge: 'pie' },
        }).charge;
        // la jauge, absente de l'ordre enregistré, revient à sa place par défaut (en tête)
        expect(card.order.slice(0, 2)).toEqual(['gauge', 'period']);
        expect(card.hidden).toEqual(['period']);
        expect(card.sizes.energy).toBe('large');
        // la période n'a qu'une taille ; une taille inconnue reprend celle par défaut
        expect(card.sizes.period).toBe('large');
        expect(card.sizes.cost).toBe('medium');
        expect(card.gauge).toBe('ring');
    });
});

describe('charge card grid', () => {
    const all = [...CHARGE_BLOCKS];

    test('default card: period, levels, one row of stats, cost and mileage side by side; ring on the left', () => {
        const layout = CHARGE_CARD_PRESETS.detailed();
        expect(showsRing(layout)).toBe(true);
        const available = all.filter(id => !id.startsWith('v2g'));
        expect(cardRows(cardBlocks(layout, available))).toEqual([
            { size: 'large', ids: ['period'] },
            { size: 'large', ids: ['levels'] },
            { size: 'small', ids: ['length', 'energy', 'levelDelta', 'power'] },
            { size: 'medium', ids: ['cost', 'mileage'] },
        ]);
    });

    test('rows: small blocks that follow each other, two medium blocks at most, one large block', () => {
        expect(cardRows([
            { id: 'length', size: 'small' },
            { id: 'energy', size: 'medium' },
            { id: 'power', size: 'medium' },
            { id: 'cost', size: 'medium' },
            { id: 'gauge', size: 'large' },
            { id: 'mileage', size: 'small' },
        ])).toEqual([
            { size: 'small', ids: ['length'] },
            { size: 'medium', ids: ['energy', 'power'] },
            { size: 'medium', ids: ['cost'] },
            { size: 'large', ids: ['gauge'] },
            { size: 'small', ids: ['mileage'] },
        ]);
    });

    test('a bar gauge is a block of the grid, a hidden gauge is nowhere', () => {
        const bar = CHARGE_CARD_PRESETS.bar();
        expect(showsRing(bar)).toBe(false);
        expect(cardBlocks(bar, all).map(block => block.id)).toContain('gauge');
        const hidden = { ...CHARGE_CARD_PRESETS.detailed(), hidden: ['gauge' as const] };
        expect(showsRing(hidden)).toBe(false);
        expect(cardBlocks(hidden, all).map(block => block.id)).not.toContain('gauge');
    });

    test('rects: blocks of a row share its width, rows are as tall as their tallest block', () => {
        const rows = cardRows([{ id: 'period', size: 'large' }, { id: 'length', size: 'small' }, { id: 'energy', size: 'small' }]);
        const { rects, height } = cardRects(rows, { period: 20, length: 30, energy: 40 }, 210, 10);
        expect(rects.period).toEqual({ x: 0, y: 0, width: 210, height: 20 });
        expect(rects.length).toEqual({ x: 0, y: 30, width: 100, height: 30 });
        expect(rects.energy).toEqual({ x: 110, y: 30, width: 100, height: 40 });
        expect(height).toBe(70);
    });

    test('drop target: the place whose center is the closest to the dragged block', () => {
        const blocks = [
            { id: 'period' as const, size: 'large' as const },
            { id: 'length' as const, size: 'small' as const },
            { id: 'energy' as const, size: 'small' as const },
        ];
        const heights = { period: 20, length: 30, energy: 30 };
        // l'énergie glissée tout en haut : avant la période
        expect(cardDropTarget(blocks, 'energy', 'small', { x: 105, y: 0 }, heights, 210, 10)).toEqual({ index: 0, size: 'small' });
        // la durée glissée à droite de sa ligne : après l'énergie
        expect(cardDropTarget(blocks, 'length', 'small', { x: 200, y: 45 }, heights, 210, 10)).toEqual({ index: 2, size: 'small' });
        expect(cardDropTarget(blocks, 'mileage', 'medium', { x: 0, y: 0 }, heights, 210, 10)).toBeNull();
    });

    test('drop target: next to a block of another size, the dragged block takes its size to share its line', () => {
        // le coût (moyen) seul sur sa ligne, l'énergie (petite) en dessous
        const blocks = [{ id: 'cost' as const, size: 'medium' as const }, { id: 'energy' as const, size: 'small' as const }];
        const heights = { cost: 30, energy: 30 };
        // glissée sur la moitié droite du coût : moyenne, à côté de lui
        expect(cardDropTarget(blocks, 'energy', 'small', { x: 160, y: 15 }, heights, 210, 10)).toEqual({ index: 1, size: 'medium' });
        // ramenée sous le coût, seule sur sa ligne : elle reprend sa taille
        const joined = [{ id: 'cost' as const, size: 'medium' as const }, { id: 'energy' as const, size: 'medium' as const }];
        expect(cardDropTarget(joined, 'energy', 'small', { x: 105, y: 55 }, heights, 210, 10)).toEqual({ index: 1, size: 'small' });
        // un bloc qui n'a qu'une taille (la période) ne la change pas
        const withPeriod = [{ id: 'cost' as const, size: 'medium' as const }, { id: 'period' as const, size: 'large' as const }];
        expect(cardDropTarget(withPeriod, 'period', 'large', { x: 160, y: 15 }, { cost: 30, period: 30 }, 210, 10)).toEqual({ index: 0, size: 'large' });
    });

    test('resize handle: steps of a block, and the closest size to the width pulled', () => {
        expect(resizeSteps('period')).toEqual(['large']);
        expect(resizeSteps('levels')).toEqual(['medium', 'large']);
        expect(resizeSteps('cost')).toEqual(['small', 'medium', 'large']);
        expect(resizeSteps('gauge')).toEqual(['ring', 'large']);
        // grille de 300 : petit 100, moyen 150, grand 300
        expect(resizedStep('energy', 'small', 0, 300)).toBe('small');
        expect(resizedStep('energy', 'small', 40, 300)).toBe('medium');
        expect(resizedStep('energy', 'medium', 90, 300)).toBe('large');
        expect(resizedStep('energy', 'large', -160, 300)).toBe('medium');
        expect(resizedStep('energy', 'large', -400, 300)).toBe('small');
        // les niveaux n'ont pas de petite taille
        expect(resizedStep('levels', 'medium', -400, 300)).toBe('medium');
        // la jauge : l'anneau tiré vers la droite devient la barre
        expect(resizedStep('gauge', 'ring', 20, 300)).toBe('ring');
        expect(resizedStep('gauge', 'ring', 150, 300)).toBe('large');
        expect(steppedSize('energy', 'small', 1)).toBe('medium');
        expect(steppedSize('energy', 'small', -1)).toBe('small');
        expect(steppedSize('gauge', 'large', -1)).toBe('ring');
    });

    test('resize handle: applied to the card (the gauge changes its style)', () => {
        const detailed = CHARGE_CARD_PRESETS.detailed();
        expect(currentStep(detailed, 'gauge')).toBe('ring');
        expect(applyResize(detailed, 'gauge', 'large').gauge).toBe('bar');
        expect(currentStep({ ...detailed, gauge: 'bar' }, 'gauge')).toBe('large');
        expect(applyResize(detailed, 'energy', 'medium').sizes.energy).toBe('medium');
    });

    test('same card as a preset: blocks not offered (V2G without V2G sessions) do not count', () => {
        const shown = all.filter(id => !id.startsWith('v2g'));
        const detailed = CHARGE_CARD_PRESETS.detailed();
        expect(isSameCard(detailed, CHARGE_CARD_PRESETS.detailed(), shown)).toBe(true);
        expect(isSameCard({ ...detailed, hidden: ['v2gBalance'] }, detailed, shown)).toBe(true);
        expect(isSameCard({ ...detailed, sizes: { ...detailed.sizes, energy: 'large' } }, detailed, shown)).toBe(false);
        expect(isSameCard({ ...detailed, gauge: 'bar' }, detailed, shown)).toBe(false);
        expect(isSameCard(CHARGE_CARD_PRESETS.compact(), detailed, shown)).toBe(false);
    });
});
