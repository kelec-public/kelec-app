/**
 * Recadrage d'une photo dans un cadre carré (côté `frame`) : l'image doit toujours couvrir tout le cadre.
 * Le décalage est celui du centre de l'image par rapport au centre du cadre, avant le zoom de l'utilisateur.
 * Fonctions pures, aussi appelées depuis les gestes (worklets).
 */

export type Size = {
    readonly width: number;
    readonly height: number;
};

/** Zoom maximum, par rapport à l'image qui couvre juste le cadre. */
export const MAX_ZOOM = 4;

/** Taille de l'image affichée sans zoom : son plus petit côté remplit le cadre. */
export function coverSize(image: Size, frame: number): Size {
    'worklet';
    const smallest = Math.min(image.width, image.height);
    if (smallest <= 0) return { width: frame, height: frame };
    const scale = frame / smallest;
    return { width: image.width * scale, height: image.height * scale };
}

export function clampZoom(zoom: number): number {
    'worklet';
    return Math.min(Math.max(zoom, 1), MAX_ZOOM);
}

/** Décalage gardé dans les limites où l'image (de côté `displayed` sans zoom) couvre encore le cadre. */
export function clampOffset(offset: number, displayed: number, zoom: number, frame: number): number {
    'worklet';
    const max = Math.max(0, (displayed * zoom - frame) / 2);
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
