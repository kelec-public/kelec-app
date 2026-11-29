import { containIn, placeBoxOn } from "../../../src/packages/kelec-profile/services/flight";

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

test('containIn donne la partie du cadre où la photo est dessinée (contain)', () => {
    // photo 2:1 dans un cadre carré : toute la largeur, centrée en hauteur
    expect(containIn({ x: 0, y: 0, width: 100, height: 100 }, 2)).toEqual({ x: 0, y: 25, width: 100, height: 50 });
    // photo 1:1 dans un cadre 200×100 : toute la hauteur, centrée en largeur
    expect(containIn({ x: 10, y: 10, width: 200, height: 100 }, 1)).toEqual({ x: 60, y: 10, width: 100, height: 100 });
});
