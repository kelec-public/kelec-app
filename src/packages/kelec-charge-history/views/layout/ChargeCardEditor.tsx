import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useTheme } from "@react-navigation/native";
import MainContext from "../../../../lib/Contexts/MainContext";
import CarsViewContext from "../../../../lib/Contexts/CarsViewContext";
import Text from "../../../../screen/Common/CustomText";
import BottomSheet from "../../../../screen/Common/bottomSheet/BottomSheet";
import Button from "../../../kelec-model/view/Button";
import { spacerM, spacerS } from "../../../kelec-model/view/Spacers";
import { subTitle2, textBody } from "../../../kelec-model/view/Titles";
import { cardSpacing, surfaces } from "../../../kelec-model/view/surfaces";
import Charge from "../../models/Charge";
import {
    CHARGE_BLOCK_SIZES, CHARGE_CARD_PRESETS, CHARGE_CARD_PRESET_IDS, ChargeBlockId, ChargeBlockSize, ChargeCardLayout, ChargeGaugeStyle,
} from "../../models/ChargesHistoryLayout";
import {
    ResizeStep, applyResize, cardBlocks, cardDropTarget, cardRects, cardRows, currentStep, isSameCard, resizeSteps, resizedStep, showsRing, steppedSize,
} from "../../services/chargeCardGrid";
import { moveItem, setItemVisible } from "../../services/itemsLayout";
import { useHistoryColours } from "../historyColours";
import ChargeLevelRing from "../ChargeLevelRing";
import { ChargeBlockPreview } from "../card/ChargeCardBlocks";
import DetailGridCard from "../detail/DetailGridCard";
import AddCardSheet from "../detail/AddCardSheet";
import ResizeHandle, { ResizeCallbacks, useResizePan } from "../detail/ResizeHandle";

type Props = {
    /** Charge de l'aperçu (la plus récente). */
    readonly charge: Charge;
    readonly layout: ChargeCardLayout;
    /** Blocs proposés (sans les éléments V2G si l'historique n'a pas de session V2G, sans le coût s'il n'y a ni tarif ni prix saisi). */
    readonly shown: readonly ChargeBlockId[];
    readonly labelOf: (id: ChargeBlockId) => string;
    readonly onChange: (layout: ChargeCardLayout) => void;
    /** Début / fin d'un glissement (la page ne doit pas défiler pendant ce temps). */
    readonly onDraggingChange: (dragging: boolean) => void;
};

const GAP = spacerS + 1;
const RING_SIZE = 62;
const GRID_SPRING = { damping: 18, stiffness: 220, mass: 0.6 };
const PRESET_KEYS = { detailed: "presetDetailed", compact: "presetCompact", minimal: "presetMinimal", bar: "presetBar" } as const;
const SIZE_KEYS: Record<ChargeBlockSize, string> = { small: "blockSizeSmall", medium: "blockSizeMedium", large: "blockSizeLarge" };
const GAUGE_KEYS: Record<ChargeGaugeStyle, string> = { ring: "chargeLevelRing", bar: "chargeLevelBar" };

/**
 * Éditeur de la carte d'une charge, comme les widgets iOS : la carte de la dernière charge, en grand. Un appui long
 * déplace un bloc (les autres se décalent), une touche ouvre ses réglages (taille, style de la jauge, déplacer, masquer),
 * « – » le masque et « Ajouter un bloc » propose les blocs masqués. Les modèles remplacent toute la carte.
 */
function ChargeCardEditor({ charge, layout, shown, labelOf, onChange, onDraggingChange }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);
    const { handleModalAnim } = useContext(CarsViewContext);
    const t = (key: string) => languageHandler.getTranslation(key);

    // ordre et taille du bloc glissé pendant un glissement (enregistrés au dépôt)
    const [drag, setDrag] = useState<{ id: ChargeBlockId; order: ChargeBlockId[]; size: ChargeBlockSize } | null>(null);
    const current = useMemo(
        () => drag ? { ...layout, order: drag.order, sizes: { ...layout.sizes, [drag.id]: drag.size } } : layout,
        [drag, layout],
    );
    const blocks = useMemo(() => cardBlocks(current, shown), [current, shown]);
    const blockIds = blocks.map(block => block.id);
    const hasRing = showsRing(current) && shown.includes('gauge');
    const hidden = current.order.filter(id => shown.includes(id) && current.hidden.includes(id));

    /* ---------------------------------- GRILLE ---------------------------------- */

    const [width, setWidth] = useState(0);
    const [measures, setMeasures] = useState<Partial<Record<ChargeBlockId, { height: number; width: number }>>>({});
    const heights = useMemo(() => {
        const result: Partial<Record<ChargeBlockId, number>> = {};
        (Object.keys(measures) as ChargeBlockId[]).forEach(id => { result[id] = measures[id]!.height; });
        return result;
    }, [measures]);
    const grid = width > 0 ? cardRects(cardRows(blocks), heights, width, GAP) : null;
    const allMeasured = grid !== null && blocks.every(({ id }) => {
        const measure = measures[id];
        return measure !== undefined && Math.abs(measure.width - (grid.rects[id]?.width ?? 0)) < 1;
    });
    // une fois affichée, la grille le reste : pendant qu'un bloc change de largeur (animée), ses mesures sont en retard
    const [isReady, setIsReady] = useState(false);
    useEffect(() => {
        if (allMeasured) setIsReady(true);
    }, [allMeasured]);
    // hauteur de la grille (les blocs y sont posés en absolu) : elle suit les blocs en douceur, la page ne saute pas
    const gridHeight = useSharedValue(0);
    const targetHeight = grid?.height ?? 0;
    useEffect(() => {
        gridHeight.value = isReady && gridHeight.value > 0 ? withSpring(targetHeight, GRID_SPRING) : targetHeight;
    }, [isReady, targetHeight, gridHeight]);
    const gridStyle = useAnimatedStyle(() => ({ height: gridHeight.value }));

    const onMeasure = useCallback((id: ChargeBlockId, height: number, measuredWidth: number) => {
        setMeasures(previous => {
            const old = previous[id];
            if (old?.height === height && old.width === measuredWidth) return previous;
            return { ...previous, [id]: { height, width: measuredWidth } };
        });
    }, []);

    const onDragMove = (id: ChargeBlockId, centerX: number, centerY: number) => {
        const target = cardDropTarget(blocks, id, layout.sizes[id], { x: centerX, y: centerY }, heights, width, GAP);
        if (!target) return;
        if (blockIds.indexOf(id) === target.index && current.sizes[id] === target.size) return;
        setDrag({ id, order: moveItem(current.order, blockIds, id, target.index), size: target.size });
    };
    const onDrop = () => {
        onDraggingChange(false);
        if (drag) onChange({ ...layout, order: drag.order, sizes: { ...layout.sizes, [drag.id]: drag.size } });
        setDrag(null);
    };

    /* --------------------------------- RÉGLAGES --------------------------------- */

    const [openBlock, setOpenBlock] = useState<ChargeBlockId | null>(null);
    const [isAddOpen, setIsAddOpen] = useState(false);
    const showSheet = (open: () => void) => {
        handleModalAnim(true);
        open();
    };
    const closeSheets = () => {
        handleModalAnim(false);
        setOpenBlock(null);
        setIsAddOpen(false);
    };

    const hide = (id: ChargeBlockId) => onChange({ ...layout, ...setItemVisible(layout, id, false) });
    const show = (id: ChargeBlockId) => onChange({ ...layout, ...setItemVisible(layout, id, true) });
    const setSize = (id: ChargeBlockId, size: ChargeBlockSize) => onChange({ ...layout, sizes: { ...layout.sizes, [id]: size } });
    const setGauge = (gauge: ChargeGaugeStyle) => onChange({ ...layout, gauge });
    // déplacer d'une place parmi les blocs de la grille (lecteur d'écran, et sans glisser)
    const shift = (id: ChargeBlockId, delta: number) => {
        const index = blockIds.indexOf(id);
        if (index < 0) return;
        onChange({ ...layout, order: moveItem(layout.order, blockIds, id, index + delta) });
    };

    /* ------------------------------- REDIMENSIONNER ------------------------------ */

    // bloc dont la poignée est tirée, et sa taille au départ
    const resizing = useRef<{ id: ChargeBlockId; from: ResizeStep } | null>(null);
    const stepLabel = (id: ChargeBlockId, step: ResizeStep) => {
        if (id === 'gauge') return t(GAUGE_KEYS[step === 'ring' ? 'ring' : 'bar']);
        return step === 'ring' ? '' : t(SIZE_KEYS[step]);
    };
    const endResize = () => {
        resizing.current = null;
        onDraggingChange(false);
        setDrag(null);
    };
    // la poignée d'un bloc (aucune s'il n'a qu'une taille) : les autres blocs s'ajustent pendant qu'elle est tirée,
    // la taille est enregistrée au lâcher
    const resizeOf = (id: ChargeBlockId): ResizeCallbacks | undefined => {
        if (resizeSteps(id).length < 2) return undefined;
        return {
            label: t("blockSize"),
            value: stepLabel(id, currentStep(current, id)),
            onStart: () => {
                resizing.current = { id, from: currentStep(layout, id) };
                onDraggingChange(true);
            },
            onChange: deltaX => {
                const start = resizing.current;
                if (start?.id !== id) return;
                const step = resizedStep(id, start.from, deltaX, width);
                if (id === 'gauge') {
                    // l'anneau et la barre ne sont pas au même endroit (la poignée disparaît) : changé tout de suite
                    if (step === start.from) return;
                    endResize();
                    onChange(applyResize(layout, id, step));
                    return;
                }
                setDrag(step === start.from || step === 'ring' ? null : { id, order: layout.order, size: step });
            },
            onEnd: deltaX => {
                const start = resizing.current;
                if (start?.id !== id) return;
                endResize();
                const step = resizedStep(id, start.from, deltaX, width);
                if (step !== start.from) onChange(applyResize(layout, id, step));
            },
            onStep: delta => onChange(applyResize(layout, id, steppedSize(id, currentStep(layout, id), delta))),
        };
    };
    const ringResize = hasRing ? resizeOf('gauge') : undefined;
    const ringPan = useResizePan(ringResize);

    const renderBlock = (id: ChargeBlockId, size: ChargeBlockSize) => (
        <View style={[styles.block, { backgroundColor: colours.surface }]}>
            <ChargeBlockPreview charge={charge} id={id} size={size} />
        </View>
    );

    return (
        <View style={styles.editor}>
            {/* modèles de départ */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presets}>
                {CHARGE_CARD_PRESET_IDS.map(presetId => {
                    const selected = isSameCard(layout, CHARGE_CARD_PRESETS[presetId](), shown);
                    return (
                        <Pressable
                            key={presetId}
                            testID={'chargeCardPreset' + presetId}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            onPress={() => onChange(CHARGE_CARD_PRESETS[presetId]())}
                            style={[styles.preset, { backgroundColor: selected ? colours.selected : colours.surface }, selected && surfaces.selected]}
                        >
                            <Text style={[subTitle2, { color: selected ? colours.text : colours.secondaryText }]}>{t(PRESET_KEYS[presetId])}</Text>
                        </Pressable>
                    );
                })}
            </ScrollView>

            {/* la carte, en grand */}
            <View testID="chargeCardEditor" style={[surfaces.card, styles.card, { backgroundColor: colours.card }]}>
                {hasRing && (
                    <View>
                        <Pressable
                            testID="chargeCardEditorRing"
                            accessibilityRole="button"
                            accessibilityLabel={labelOf('gauge')}
                            onPress={() => showSheet(() => setOpenBlock('gauge'))}
                            style={[styles.block, { backgroundColor: colours.surface }]}
                        >
                            <ChargeLevelRing size={RING_SIZE} startLevel={charge.getStartPercentage()} endLevel={charge.getEndPercentage()} isV2G={charge.isV2G} />
                        </Pressable>
                        {/* tirée vers la droite, l'anneau devient la barre */}
                        {ringResize && <ResizeHandle gesture={ringPan.gesture} resize={ringResize} testID="resizeChargeCardEditorRing" />}
                    </View>
                )}
                <Animated.View
                    style={[styles.grid, grid ? [gridStyle, !isReady && styles.hidden] : styles.column]}
                    onLayout={event => setWidth(event.nativeEvent.layout.width)}
                >
                    {blocks.map(({ id, size }, index) => (
                        <DetailGridCard
                            key={id}
                            id={id}
                            rect={grid?.rects[id] ?? null}
                            index={index}
                            isLarge={size === 'large'}
                            isArranging
                            jiggle={false}
                            animate={isReady}
                            hideLabel={t("hideBlock")}
                            testIDPrefix="chargeBlock"
                            onMeasure={onMeasure}
                            onDragStart={() => onDraggingChange(true)}
                            onDragMove={onDragMove}
                            onDrop={onDrop}
                            onHide={hide}
                            onPress={blockId => showSheet(() => setOpenBlock(blockId))}
                            resize={resizeOf(id)}
                        >
                            {renderBlock(id, size)}
                        </DetailGridCard>
                    ))}
                </Animated.View>
            </View>
            <Text style={[subTitle2, { color: colours.secondaryText }]}>{t("chargeCardEditorHint")}</Text>
            <Button
                testID="addChargeBlockButton"
                text={t("addBlock")}
                icon="add"
                iconPosition="start"
                disabled={hidden.length === 0}
                onPress={() => showSheet(() => setIsAddOpen(true))}
                buttonStyle={theme.buttons.neutral}
            />

            <AddCardSheet
                testID="addChargeBlockSheet"
                itemTestIDPrefix="showChargeBlock"
                visible={isAddOpen}
                hidden={hidden}
                labelOf={labelOf}
                renderCard={id => renderBlock(id, current.sizes[id])}
                isLarge={id => current.sizes[id] === 'large'}
                title={t("addBlock")}
                onShow={id => {
                    show(id);
                    if (hidden.length <= 1) closeSheets();
                }}
                onClose={closeSheets}
            />
            <BlockSheet
                id={openBlock}
                layout={current}
                label={openBlock ? labelOf(openBlock) : ''}
                canMove={openBlock !== null && blockIds.includes(openBlock)}
                isFirst={openBlock !== null && blockIds.indexOf(openBlock) === 0}
                isLast={openBlock !== null && blockIds.indexOf(openBlock) === blockIds.length - 1}
                onSize={setSize}
                onGauge={setGauge}
                onShift={shift}
                onHide={id => {
                    hide(id);
                    closeSheets();
                }}
                onClose={closeSheets}
            />
        </View>
    );
}

type BlockSheetProps = {
    readonly id: ChargeBlockId | null;
    readonly layout: ChargeCardLayout;
    readonly label: string;
    /** Le bloc est dans la grille (l'anneau, à gauche, ne se déplace pas). */
    readonly canMove: boolean;
    readonly isFirst: boolean;
    readonly isLast: boolean;
    readonly onSize: (id: ChargeBlockId, size: ChargeBlockSize) => void;
    readonly onGauge: (gauge: ChargeGaugeStyle) => void;
    readonly onShift: (id: ChargeBlockId, delta: number) => void;
    readonly onHide: (id: ChargeBlockId) => void;
    readonly onClose: () => void;
};

/** Réglages d'un bloc : taille (celles qui ont du sens), style de la jauge, déplacer d'une place, masquer. */
function BlockSheet(props: BlockSheetProps): React.JSX.Element {
    const { id, layout, label, canMove, isFirst, isLast, onSize, onGauge, onShift, onHide, onClose } = props;
    const theme = useTheme();
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const sizes = id ? CHARGE_BLOCK_SIZES[id] : [];

    return (
        <BottomSheet testID="chargeBlockSheet" title={label} visible={id !== null} onClose={onClose}>
            {id !== null && (
                <View style={styles.sheet}>
                    {id === 'gauge' && (
                        <View style={styles.sheetGroup}>
                            <Text style={[textBody, { color: colours.text }]}>{t("gaugeStyle")}</Text>
                            <Segments
                                testID="chargeGaugeStyle"
                                options={(['ring', 'bar'] as const).map(value => ({ value, label: t(GAUGE_KEYS[value]) }))}
                                value={layout.gauge}
                                onChange={onGauge}
                            />
                        </View>
                    )}
                    {sizes.length > 1 && (
                        <View style={styles.sheetGroup}>
                            <Text style={[textBody, { color: colours.text }]}>{t("blockSize")}</Text>
                            <Segments
                                testID="chargeBlockSize"
                                // du plus petit au plus grand
                                options={(['small', 'medium', 'large'] as const).filter(size => sizes.includes(size)).map(value => ({ value, label: t(SIZE_KEYS[value]) }))}
                                value={layout.sizes[id]}
                                onChange={size => onSize(id, size)}
                            />
                        </View>
                    )}
                    {canMove && (
                        <View style={styles.sheetButtons}>
                            <View style={styles.sheetButton}>
                                <Button testID="chargeBlockMoveUp" text={t("moveUp")} icon="arrow-upward" iconPosition="start" disabled={isFirst} onPress={() => onShift(id, -1)} buttonStyle={theme.buttons.neutral} />
                            </View>
                            <View style={styles.sheetButton}>
                                <Button testID="chargeBlockMoveDown" text={t("moveDown")} icon="arrow-downward" iconPosition="start" disabled={isLast} onPress={() => onShift(id, 1)} buttonStyle={theme.buttons.neutral} />
                            </View>
                        </View>
                    )}
                    <Button testID="chargeBlockHide" text={t("hideBlock")} icon="visibility-off" iconPosition="start" onPress={() => onHide(id)} buttonStyle={theme.buttons.neutral} />
                </View>
            )}
        </BottomSheet>
    );
}

type SegmentsProps<T extends string> = {
    readonly testID: string;
    readonly options: readonly { value: T; label: string }[];
    readonly value: T;
    readonly onChange: (value: T) => void;
};

function Segments<T extends string>({ testID, options, value, onChange }: SegmentsProps<T>): React.JSX.Element {
    const colours = useHistoryColours();
    return (
        <View style={[surfaces.segments, { backgroundColor: colours.surface }]}>
            {options.map(option => {
                const selected = option.value === value;
                return (
                    <Pressable
                        key={option.value}
                        testID={testID + option.value}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => onChange(option.value)}
                        style={[surfaces.segment, selected && [surfaces.selected, { backgroundColor: colours.selected }]]}
                    >
                        <Text style={[styles.segmentLabel, { color: selected ? colours.text : colours.secondaryText }]}>{option.label}</Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    editor: {
        gap: spacerM,
    },
    presets: {
        gap: spacerS + 3,
    },
    preset: {
        ...surfaces.pill,
        paddingHorizontal: 14,
        paddingVertical: 8,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacerM,
        padding: cardSpacing.inset - 4,
    },
    grid: {
        flex: 1,
    },
    column: {
        gap: GAP,
    },
    hidden: {
        opacity: 0,
    },
    // un bloc de l'éditeur : fond léger pour voir ce qui se déplace
    block: {
        borderRadius: 10,
        padding: 6,
    },
    sheet: {
        gap: cardSpacing.gap,
        paddingTop: spacerM,
        paddingBottom: cardSpacing.inset,
    },
    sheetGroup: {
        gap: spacerS + 3,
    },
    sheetButtons: {
        flexDirection: 'row',
        gap: spacerM,
    },
    sheetButton: {
        flex: 1,
    },
    segmentLabel: {
        textAlign: 'center',
        fontSize: 13,
    },
});

export default ChargeCardEditor;
