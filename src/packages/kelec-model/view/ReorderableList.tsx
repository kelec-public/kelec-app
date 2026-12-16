import { Fragment, useEffect, useState } from "react";
import { AccessibilityActionEvent, StyleSheet, Switch, View } from "react-native";
import Animated, { SharedValue, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { scheduleOnRN } from "react-native-worklets";
import Icon from "react-native-vector-icons/MaterialIcons";
import Text from "../../../screen/Common/CustomText";
import { PRIMARY_COLOUR } from "../lib/colours";
import { spacerM } from "./Spacers";
import { textBody } from "./Titles";
import { surfaces, useSurfaceColours } from "./surfaces";

export type ReorderableItem<T extends string> = {
    id: T;
    /** Libellé déjà traduit. */
    label: string;
    /** Icône MaterialIcons, ou élément déjà dessiné. */
    icon?: string | React.ReactNode;
};

type Props<T extends string> = {
    /** Lignes, dans l'ordre affiché. */
    readonly items: readonly ReorderableItem<T>[];
    /** Lignes dont l'interrupteur est éteint. */
    readonly hidden: readonly T[];
    readonly onToggle: (id: T, visible: boolean) => void;
    /** Ligne déposée à la position `toIndex` (parmi `items`). */
    readonly onMove: (id: T, toIndex: number) => void;
    /** Début et fin d'un glissement : la page doit arrêter de défiler pendant qu'une ligne est glissée. */
    readonly onDragStateChange?: (isDragging: boolean) => void;
    /** Préfixe des testID : `<testID>Switch<id>`, `<testID>Handle<id>`. */
    readonly testID: string;
    /** Actions du lecteur d'écran sur la poignée (déjà traduites). */
    readonly moveUpLabel: string;
    readonly moveDownLabel: string;
};

const SPRING = { damping: 20, stiffness: 260, mass: 0.6 };
const SHIFT_MS = 160;

/**
 * Nouvelle position d'une ligne glissée : `heights` les hauteurs des lignes (dans l'ordre), `from` sa position,
 * `translationY` son déplacement. Elle prend la place d'une voisine dès que son bord dépasse le milieu de celle-ci.
 */
export function reorderIndex(heights: readonly number[], from: number, translationY: number): number {
    'worklet';
    let index = from;
    let offset = translationY;
    // une seule direction : après avoir dépassé une ligne, le reste du déplacement peut être de l'autre signe
    if (offset > 0) {
        while (index < heights.length - 1 && offset > heights[index + 1] / 2) {
            offset -= heights[index + 1];
            index++;
        }
    } else {
        while (index > 0 && -offset > heights[index - 1] / 2) {
            offset += heights[index - 1];
            index--;
        }
    }
    return index;
}

type DragState = {
    /** Position de la ligne glissée (-1 : aucune). */
    from: SharedValue<number>;
    /** Position où elle serait déposée. */
    to: SharedValue<number>;
    translationY: SharedValue<number>;
    heights: SharedValue<number[]>;
};

/**
 * Liste de réglages qu'on peut réordonner, comme les réglages iOS : chaque ligne a une icône, un libellé, un interrupteur
 * (afficher ou non) et une poignée à glisser. Les autres lignes s'écartent pendant le glissement ; l'ordre est rendu au dépôt.
 * Avec un lecteur d'écran, la poignée propose « monter » et « descendre ».
 */
function ReorderableList<T extends string>(props: Props<T>): React.JSX.Element {
    const { items, hidden, onToggle, onMove, onDragStateChange, testID, moveUpLabel, moveDownLabel } = props;
    const colours = useSurfaceColours();
    const [measured, setMeasured] = useState<Partial<Record<T, number>>>({});

    const drag: DragState = {
        from: useSharedValue(-1),
        to: useSharedValue(-1),
        translationY: useSharedValue(0),
        heights: useSharedValue<number[]>([]),
    };

    const order = items.map(item => item.id).join(',');
    useEffect(() => {
        drag.heights.value = items.map(item => measured[item.id] ?? 0);
    }, [items, measured, drag.heights]);

    // nouvel ordre rendu : la ligne déposée est à sa place, plus rien n'est décalé
    useEffect(() => {
        drag.from.value = -1;
        drag.to.value = -1;
        drag.translationY.value = 0;
    }, [order, drag.from, drag.to, drag.translationY]);

    const drop = (id: T, toIndex: number) => {
        onDragStateChange?.(false);
        if (toIndex !== items.findIndex(item => item.id === id)) onMove(id, toIndex);
    };

    return (
        <View>
            {items.map((item, index) => (
                <Fragment key={item.id}>
                    {index > 0 && <View style={[surfaces.divider, styles.divider, { backgroundColor: colours.separator }]} />}
                    <ReorderableRow
                        item={item}
                        index={index}
                        count={items.length}
                        visible={!hidden.includes(item.id)}
                        drag={drag}
                        testID={testID}
                        moveUpLabel={moveUpLabel}
                        moveDownLabel={moveDownLabel}
                        onMeasure={height => setMeasured(current => current[item.id] === height ? current : { ...current, [item.id]: height })}
                        onToggle={visible => onToggle(item.id, visible)}
                        onDragStart={() => onDragStateChange?.(true)}
                        onDrop={toIndex => drop(item.id, toIndex)}
                        onMove={toIndex => onMove(item.id, toIndex)}
                    />
                </Fragment>
            ))}
        </View>
    );
}

type RowProps<T extends string> = {
    readonly item: ReorderableItem<T>;
    readonly index: number;
    readonly count: number;
    readonly visible: boolean;
    readonly drag: DragState;
    readonly testID: string;
    readonly moveUpLabel: string;
    readonly moveDownLabel: string;
    /** Hauteur de la ligne, séparateur compris (pas entre deux lignes). */
    readonly onMeasure: (height: number) => void;
    readonly onToggle: (visible: boolean) => void;
    readonly onDragStart: () => void;
    readonly onDrop: (toIndex: number) => void;
    readonly onMove: (toIndex: number) => void;
};

function ReorderableRow<T extends string>(props: RowProps<T>): React.JSX.Element {
    const { item, index, count, visible, drag, testID, moveUpLabel, moveDownLabel, onMeasure, onToggle, onDragStart, onDrop, onMove } = props;
    const colours = useSurfaceColours();

    const pan = usePanGesture({
        onActivate: () => {
            'worklet';
            drag.from.value = index;
            drag.to.value = index;
            drag.translationY.value = 0;
            scheduleOnRN(onDragStart);
        },
        onUpdate: event => {
            'worklet';
            drag.translationY.value = event.translationY;
            drag.to.value = reorderIndex(drag.heights.value, index, event.translationY);
        },
        onDeactivate: () => {
            'worklet';
            const to = drag.to.value;
            if (to === index) {
                // remise à sa place : rien ne change
                drag.translationY.value = withSpring(0, SPRING);
                drag.from.value = -1;
                drag.to.value = -1;
            }
            scheduleOnRN(onDrop, to);
        },
    });

    const animatedStyle = useAnimatedStyle(() => {
        const from = drag.from.value;
        const to = drag.to.value;
        const isDragged = from === index;
        // ligne glissée : suit le doigt ; les lignes entre son départ et sa place visée s'écartent de sa hauteur
        let shift = 0;
        if (from >= 0 && !isDragged) {
            const height = drag.heights.value[from] ?? 0;
            if (from < to && index > from && index <= to) shift = -height;
            if (from > to && index >= to && index < from) shift = height;
        }
        return {
            transform: [
                { translateY: isDragged ? drag.translationY.value : withTiming(shift, { duration: SHIFT_MS }) },
                { scale: withSpring(isDragged ? 1.02 : 1, SPRING) },
            ],
            zIndex: isDragged ? 10 : 1,
            shadowOpacity: withTiming(isDragged ? 0.15 : 0),
        };
    });

    const onAccessibilityAction = (event: AccessibilityActionEvent) => {
        if (event.nativeEvent.actionName === 'moveUp' && index > 0) onMove(index - 1);
        if (event.nativeEvent.actionName === 'moveDown' && index < count - 1) onMove(index + 1);
    };

    return (
        <Animated.View
            testID={testID + 'Row' + item.id}
            onLayout={event => onMeasure(event.nativeEvent.layout.height)}
            style={[styles.row, { backgroundColor: colours.card }, animatedStyle]}
        >
            {typeof item.icon === 'string'
                ? <Icon name={item.icon} size={20} color={colours.secondaryText} style={styles.icon} />
                : item.icon !== undefined && <View style={styles.icon}>{item.icon}</View>}
            <Text style={[textBody, styles.label, { color: visible ? colours.text : colours.secondaryText }]}>{item.label}</Text>
            <Switch
                testID={testID + 'Switch' + item.id}
                accessibilityLabel={item.label}
                value={visible}
                onValueChange={onToggle}
                trackColor={{ true: PRIMARY_COLOUR }}
                // iOS : Switch s'aligne en haut par défaut (alignSelf: 'flex-start' dans React Native)
                style={styles.switch}
            />
            <GestureDetector gesture={pan}>
                <View
                    testID={testID + 'Handle' + item.id}
                    hitSlop={spacerM}
                    style={styles.handle}
                    accessible
                    accessibilityLabel={item.label}
                    accessibilityActions={[{ name: 'moveUp', label: moveUpLabel }, { name: 'moveDown', label: moveDownLabel }]}
                    onAccessibilityAction={onAccessibilityAction}
                >
                    <Icon name="drag-handle" size={24} color={colours.secondaryText} />
                </View>
            </GestureDetector>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerM,
        minHeight: 52,
        paddingVertical: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 10,
    },
    icon: {
        width: 20,
        alignItems: 'center',
    },
    switch: {
        alignSelf: 'center',
    },
    label: {
        flex: 1,
        flexWrap: 'wrap',
    },
    handle: {
        paddingVertical: spacerM,
    },
    // aligné sur le texte (après l'icône)
    divider: {
        marginLeft: 20 + spacerM,
    },
});

export default ReorderableList;
