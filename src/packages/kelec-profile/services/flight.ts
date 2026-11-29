/** Rectangle à l'écran (coordonnées de la fenêtre, comme `measureInWindow`). */
export type Rect = { x: number; y: number; width: number; height: number };

/**
 * Place une boîte de taille `base` (posée en haut à gauche de l'écran) sur `rect` : même centre,
 * agrandie ou réduite sans déformation pour tenir dans `rect` (comme une image en `contain`).
 */
export function placeBoxOn(rect: Rect, base: { width: number; height: number }) {
    return {
        translateX: rect.x + rect.width / 2 - base.width / 2,
        translateY: rect.y + rect.height / 2 - base.height / 2,
        scale: Math.min(rect.width / base.width, rect.height / base.height),
    };
}

/**
 * Partie de `rect` où une image de proportions `aspect` (largeur / hauteur) est réellement dessinée en `contain` :
 * le plus grand rectangle de ces proportions qui tient dans `rect`, centré.
 */
export function containIn(rect: Rect, aspect: number): Rect {
    const width = Math.min(rect.width, rect.height * aspect);
    const height = width / aspect;
    return {
        x: rect.x + (rect.width - width) / 2,
        y: rect.y + (rect.height - height) / 2,
        width,
        height,
    };
}
