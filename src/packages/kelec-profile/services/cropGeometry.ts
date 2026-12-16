/**
 * Recadrage d'une photo dans un cadre carré (côté `frame`). Sans zoom, toute la photo est visible :
 * son plus grand côté remplit le cadre, et le reste du cadre est transparent (photo plus large que haute, ou l'inverse).
 * Le décalage est celui du centre de l'image par rapport au centre du cadre, avant le zoom de l'utilisateur.
 * Fonctions pures, aussi appelées depuis les gestes (worklets).
 */

export type Size = {
    readonly width: number;
    readonly height: number;
};

/** Zoom maximum, par rapport à l'image qui couvre juste le cadre (son plus petit côté le remplit). */
export const MAX_COVER_ZOOM = 4;

/** Taille de l'image affichée sans zoom : son plus grand côté remplit le cadre, elle est vue en entier. */
export function fitSize(image: Size, frame: number): Size {
    'worklet';
    const largest = Math.max(image.width, image.height);
    if (largest <= 0 || Math.min(image.width, image.height) <= 0) return { width: frame, height: frame };
    const scale = frame / largest;
    return { width: image.width * scale, height: image.height * scale };
}

/** Zoom maximum de cette image : `MAX_COVER_ZOOM` fois le zoom où elle couvre tout le cadre. */
export function maxZoom(image: Size): number {
    'worklet';
    const smallest = Math.min(image.width, image.height);
    if (smallest <= 0) return MAX_COVER_ZOOM;
    return MAX_COVER_ZOOM * Math.max(image.width, image.height) / smallest;
}

export function clampZoom(zoom: number, max: number): number {
    'worklet';
    return Math.min(Math.max(zoom, 1), max);
}

/**
 * Décalage gardé dans les limites, sur un axe où l'image mesure `displayed` sans zoom :
 * plus grande que le cadre, elle le couvre encore ; plus petite, elle reste entière dedans.
 */
export function clampOffset(offset: number, displayed: number, zoom: number, frame: number): number {
    'worklet';
    const max = Math.abs(displayed * zoom - frame) / 2;
    return Math.min(Math.max(offset, -max), max);
}

/**
 * Décalage après un zoom de rapport `ratio` autour d'un point (`focal`, depuis le centre du cadre) :
 * le point de l'image sous les doigts reste sous les doigts.
 */
export function zoomAround(offset: number, focal: number, ratio: number): number {
    'worklet';
    return focal + (offset - focal) * ratio;
}
