import { clampOffset, clampZoom, coverSize, MAX_ZOOM, zoomAround } from "../../../src/packages/kelec-profile/services/cropGeometry";

describe('recadrage de la photo', () => {
    test("l'image sans zoom couvre juste le cadre", () => {
        expect(coverSize({ width: 4000, height: 3000 }, 300)).toEqual({ width: 400, height: 300 });
        expect(coverSize({ width: 1000, height: 2000 }, 300)).toEqual({ width: 300, height: 600 });
        expect(coverSize({ width: 0, height: 0 }, 300)).toEqual({ width: 300, height: 300 });
    });

    test('le zoom reste entre 1 et le maximum', () => {
        expect(clampZoom(0.5)).toBe(1);
        expect(clampZoom(2)).toBe(2);
        expect(clampZoom(10)).toBe(MAX_ZOOM);
    });

    test("le décalage ne laisse jamais apparaître de vide dans le cadre", () => {
        // 400 de large dans un cadre de 300 : 50 de chaque côté
        expect(clampOffset(80, 400, 1, 300)).toBe(50);
        expect(clampOffset(-80, 400, 1, 300)).toBe(-50);
        expect(clampOffset(20, 400, 1, 300)).toBe(20);
        // côté qui remplit juste le cadre : pas de déplacement
        expect(clampOffset(30, 300, 1, 300)).toBe(0);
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
