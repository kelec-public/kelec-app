export type Styles = Record<string, object>;

/** Copie de `styles` aux textes mis à l'échelle (`fontSize`, `lineHeight`) ; les autres styles ne changent pas. */
export function scaleTextStyles<S extends Styles>(styles: S, scale: number): S {
    if (scale === 1) return styles;
    const result: Styles = {};
    Object.keys(styles).forEach(key => {
        const style = styles[key] as { fontSize?: number; lineHeight?: number };
        result[key] = style.fontSize === undefined && style.lineHeight === undefined ? style : {
            ...style,
            ...(style.fontSize !== undefined && { fontSize: style.fontSize * scale }),
            ...(style.lineHeight !== undefined && { lineHeight: style.lineHeight * scale }),
        };
    });
    return result as S;
}

