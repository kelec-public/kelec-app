import { placeBoxOn } from "../../../src/packages/kelec-profile/services/flight";

test('placeBoxOn centre la boîte sur le rectangle, agrandie sans déformation', () => {
    // boîte 100×50 posée sur un rectangle 300×300 en (10, 20) : limitée par la largeur
    expect(placeBoxOn({ x: 10, y: 20, width: 300, height: 300 }, { width: 100, height: 50 })).toEqual({
        translateX: 10 + 150 - 50,
        translateY: 20 + 150 - 25,
        scale: 3,
    });
    // même taille : aucun agrandissement
    expect(placeBoxOn({ x: 0, y: 0, width: 100, height: 50 }, { width: 100, height: 50 }).scale).toBe(1);
});
