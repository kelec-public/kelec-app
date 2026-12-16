import { clampOffset, clampZoom, fitSize, MAX_COVER_ZOOM, maxZoom, zoomAround } from "../../../src/packages/kelec-profile/services/cropGeometry";

describe('recadrage de la photo', () => {
    test("l'image sans zoom est vue en entier : son plus grand côté remplit le cadre", () => {
        expect(fitSize({ width: 4000, height: 2000 }, 300)).toEqual({ width: 300, height: 150 });
        expect(fitSize({ width: 1000, height: 2000 }, 300)).toEqual({ width: 150, height: 300 });
        expect(fitSize({ width: 0, height: 0 }, 300)).toEqual({ width: 300, height: 300 });
    });

    test("le zoom maximum dépend de la forme de l'image", () => {
        expect(maxZoom({ width: 1000, height: 1000 })).toBe(MAX_COVER_ZOOM);
        // 2 fois plus large : couvrir le cadre demande déjà un zoom × 2
        expect(maxZoom({ width: 2000, height: 1000 })).toBe(MAX_COVER_ZOOM * 2);
    });

    test('le zoom reste entre 1 et le maximum', () => {
        expect(clampZoom(0.5, 4)).toBe(1);
        expect(clampZoom(2, 4)).toBe(2);
        expect(clampZoom(10, 4)).toBe(4);
    });

    test("le décalage garde l'image dans les limites du cadre", () => {
        // plus grande que le cadre (400 dans 300) : elle le couvre encore, 50 de chaque côté
        expect(clampOffset(80, 400, 1, 300)).toBe(50);
        expect(clampOffset(-80, 400, 1, 300)).toBe(-50);
        expect(clampOffset(20, 400, 1, 300)).toBe(20);
        // côté qui remplit juste le cadre : pas de déplacement
        expect(clampOffset(30, 300, 1, 300)).toBe(0);
        // plus petite que le cadre (150 dans 300) : elle reste entière dedans, 75 de chaque côté
        expect(clampOffset(100, 150, 1, 300)).toBe(75);
        // zoom × 2 : 800 de large, 250 de chaque côté
        expect(clampOffset(400, 400, 2, 300)).toBe(250);
    });

    test('le point sous les doigts reste sous les doigts', () => {
        // zoom × 2 autour du centre : le décalage double
        expect(zoomAround(10, 0, 2)).toBe(20);
        // autour du point zoomé lui-même : il ne bouge pas
        expect(zoomAround(10, 10, 2)).toBe(10);
    });
});
