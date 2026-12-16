import { cardSpacing } from "../../../kelec-model/view/surfaces";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { DETAIL_CARD_SIZES, DetailCardId } from "../../models/ChargeDetailLayout";
import { dropIndex, gridRects, packGrid } from "../../services/detailGrid";
import DetailGridCard from "./DetailGridCard";

export type DetailGridItem = {
    readonly id: DetailCardId;
    readonly node: React.ReactNode;
};

type Props = {
    /** Cartes affichées, dans l'ordre. */
    readonly items: readonly DetailGridItem[];
    readonly isArranging: boolean;
    readonly hideLabel: string;
    /** La carte glissée prend la place `toIndex` parmi les cartes affichées. */
    readonly onMove: (id: DetailCardId, toIndex: number) => void;
    readonly onDrop: () => void;
    readonly onHide: (id: DetailCardId) => void;
    /** Début / fin d'un glissement (la page ne doit pas défiler pendant ce temps). */
    readonly onDraggingChange: (dragging: boolean) => void;
};

const GAP = cardSpacing.gap;

/**
 * Grille du détail d'une charge, comme les widgets de l'écran d'accueil iOS : deux colonnes, petites cartes sur une colonne,
 * grandes sur toute la largeur, placées dans l'ordre dans la première place libre (`packGrid`).
 * Les cartes sont mesurées, puis posées en absolu ; tant que la largeur n'est pas connue, elles sont l'une sous l'autre.
 */
function ChargeDetailGrid({ items, isArranging, hideLabel, onMove, onDrop, onHide, onDraggingChange }: Props): React.JSX.Element {
    const [width, setWidth] = useState(0);
    // hauteur de chaque carte, avec la largeur à laquelle elle a été mesurée (une petite carte s'allonge si elle rétrécit)
    const [measures, setMeasures] = useState<Partial<Record<DetailCardId, { height: number; width: number }>>>({});
    const heights = useMemo(() => {
        const result: Partial<Record<DetailCardId, number>> = {};
        (Object.keys(measures) as DetailCardId[]).forEach(id => { result[id] = measures[id]!.height; });
        return result;
    }, [measures]);

    const idsKey = items.map(item => item.id).join(',');
    const ids = useMemo(() => (idsKey === '' ? [] : idsKey.split(',')) as DetailCardId[], [idsKey]);
    const grid = useMemo(
        () => width > 0 ? gridRects(packGrid(ids), heights, width, GAP) : null,
        [ids, heights, width],
    );
    // toutes les cartes mesurées à leur largeur dans la grille : la grille peut s'afficher
    const allMeasured = grid !== null && ids.every(id => {
        const measure = measures[id];
        return measure !== undefined && Math.abs(measure.width - grid.rects[id].width) < 1;
    });
    // une fois affichée, la grille le reste : pendant qu'une carte change de largeur (animée), ses mesures sont en retard
    const [isReady, setIsReady] = useState(false);
    useEffect(() => {
        if (allMeasured) setIsReady(true);
    }, [allMeasured]);

    const onMeasure = useCallback((id: DetailCardId, height: number, measuredWidth: number) => {
        setMeasures(current => {
            const previous = current[id];
            if (previous?.height === height && previous.width === measuredWidth) return current;
            return { ...current, [id]: { height, width: measuredWidth } };
        });
    }, []);

    const onDragMove = useCallback((id: DetailCardId, centerX: number, centerY: number) => {
        onMove(id, dropIndex(ids, id, { x: centerX, y: centerY }, heights, width, GAP));
    }, [ids, heights, width, onMove]);

    const onDragStart = useCallback(() => onDraggingChange(true), [onDraggingChange]);
    const onDragEnd = useCallback(() => {
        onDraggingChange(false);
        onDrop();
    }, [onDraggingChange, onDrop]);

    return (
        <View
            testID="chargeDetailGrid"
            onLayout={event => setWidth(event.nativeEvent.layout.width)}
            // posées en absolu, les cartes ne donnent pas sa hauteur à la grille ; masquée tant qu'elles ne sont pas mesurées
            style={grid ? [{ height: grid.height }, !isReady && styles.hidden] : styles.column}
        >
            {items.map((item, index) => (
                <DetailGridCard
                    key={item.id}
                    id={item.id}
                    rect={grid?.rects[item.id] ?? null}
                    index={index}
                    isLarge={DETAIL_CARD_SIZES[item.id] === 'large'}
                    isArranging={isArranging}
                    animate={isReady}
                    hideLabel={hideLabel}
                    onMeasure={onMeasure}
                    onDragStart={onDragStart}
                    onDragMove={onDragMove}
                    onDrop={onDragEnd}
                    onHide={onHide}
                >
                    {item.node}
                </DetailGridCard>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    column: {
        gap: GAP,
    },
    hidden: {
        opacity: 0,
    },
});

export default ChargeDetailGrid;
