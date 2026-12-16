import { useCallback, useContext, useEffect, useMemo, useState } from "react";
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
import { BlockSize, BlocksLayout, GridBlock, RowLimits, gridDropTarget, gridRects, gridRows } from "../../services/blockGrid";
import { moveItem, setItemVisible } from "../../services/itemsLayout";
import { useHistoryColours } from "../historyColours";
import DetailGridCard from "../detail/DetailGridCard";
import AddCardSheet from "../detail/AddCardSheet";
import { ScreenRect, SizeHandleProps } from "../detail/SizeHandle";
import SizeMenu from "../detail/SizeMenu";

export const EDITOR_GAP = spacerS + 1;
const GRID_SPRING = { damping: 18, stiffness: 220, mass: 0.6 };
export const SIZE_KEYS: Record<BlockSize, string> = { small: "blockSizeSmall", medium: "blockSizeMedium", large: "blockSizeLarge" };

/** Menu des tailles d'un bloc : ses tailles (un bloc peut en avoir d'autres que celles de la grille, ex. l'anneau de la jauge). */
export type SizeMenuSpec<T extends string, L> = {
    readonly steps: (id: T) => readonly string[];
    readonly current: (layout: L, id: T) => string;
    readonly apply: (layout: L, id: T, step: string) => L;
    readonly label: (id: T, step: string) => string;
};

/** Ce qu'un élément hors de la grille (l'anneau de la jauge) peut faire : ouvrir les réglages ou le menu des tailles d'un bloc. */
export type LeadingApi<T extends string, L> = {
    readonly current: L;
    readonly openSheet: (id: T) => void;
    readonly sizeHandleOf: (id: T) => SizeHandleProps | undefined;
};

type Props<T extends string, L extends BlocksLayout<T>> = {
    readonly layout: L;
    /** Blocs proposés (ex. sans le coût s'il n'y a ni tarif ni prix saisi). */
    readonly shown: readonly T[];
    /** Blocs de la grille, dans l'ordre, à leur taille. */
    readonly blocksOf: (layout: L) => GridBlock<T>[];
    readonly limits: RowLimits;
    /** Tailles permises d'un bloc dans la grille (la première est celle par défaut). */
    readonly sizesOf: (id: T) => readonly BlockSize[];
    readonly labelOf: (id: T) => string;
    /**
     * Le contenu d'un bloc à cette taille, tel qu'il s'affichera. Dans la grille, `rowHeight` est la hauteur de sa ligne
     * (son plus haut bloc) : un fond peut s'y étirer, comme dans la vraie carte, sans changer la hauteur mesurée du bloc.
     * Absente dans la feuille d'ajout.
     */
    readonly renderBlock: (id: T, size: BlockSize, rowHeight?: number) => React.ReactNode;
    /** Modèles de départ (libellés traduits) ; `isPreset` : la carte est exactement ce modèle. */
    readonly presets: readonly { id: string; label: string; layout: () => L }[];
    readonly isPreset: (layout: L, preset: L) => boolean;
    readonly sizeMenu: SizeMenuSpec<T, L>;
    /**
     * Préfixes des testID : `<card>Editor`, `<card>Preset<id>` ; `<block>Card<id>` (et `hide…`, `press…`, `size…`),
     * `add<Block>Button`, `add<Block>Sheet`, `show<Block><id>`, `<block>Sheet`, `<block>Size<size>`, `<block>MoveUp`,
     * `<block>MoveDown`, `<block>Hide`, `<block>SizeMenu<taille>`.
     */
    readonly testIDs: { readonly card: string; readonly block: string };
    readonly onChange: (layout: L) => void;
    /** Début / fin d'un glissement (la page ne doit pas défiler pendant ce temps). */
    readonly onDraggingChange: (dragging: boolean) => void;
    /**
     * Les blocs d'une ligne prennent tous sa hauteur (boutons et zone touchable jusqu'en bas), comme les tuiles de la vraie
     * carte ; le fond étiré est dessiné par `renderBlock` (avec `rowHeight`).
     */
    readonly stretchRows?: boolean;
    /** Au-dessus des blocs, dans la carte (ex. l'en-tête du bilan). */
    readonly header?: React.ReactNode;
    /** À gauche des blocs, dans la carte (l'anneau de la jauge). */
    readonly renderLeading?: (api: LeadingApi<T, L>) => React.ReactNode;
    /** Réglages propres à un bloc, en haut de sa feuille (le style de la jauge). */
    readonly renderSheetExtra?: (id: T, layout: L) => React.ReactNode;
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Éditeur d'une carte en blocs, comme les widgets iOS : la carte en grand. Un appui long déplace un bloc (les autres se
 * décalent ; posé à côté d'un bloc d'une autre taille, il prend sa taille), le bouton ↗↙ ouvre le menu de ses tailles,
 * une touche ouvre ses réglages (taille, déplacer, masquer), « – » le masque et « Ajouter un bloc » propose les blocs masqués.
 * Les modèles remplacent toute la carte.
 */
function BlockGridEditor<T extends string, L extends BlocksLayout<T>>(props: Props<T, L>): React.JSX.Element {
    const { layout, shown, blocksOf, limits, sizesOf, labelOf, renderBlock, presets, isPreset, sizeMenu: sizeSpec, testIDs, onChange, onDraggingChange } = props;
    const colours = useHistoryColours();
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);
    const { handleModalAnim } = useContext(CarsViewContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const blockPrefix = capitalize(testIDs.block);

    // ordre et taille du bloc glissé pendant un glissement (enregistrés au dépôt)
    const [drag, setDrag] = useState<{ id: T; order: T[]; size: BlockSize } | null>(null);
    const current = useMemo<L>(
        () => drag ? { ...layout, order: drag.order, sizes: { ...layout.sizes, [drag.id]: drag.size } } : layout,
        [drag, layout],
    );
    const blocks = useMemo(() => blocksOf(current), [blocksOf, current]);
    const blockIds = blocks.map(block => block.id);
    const hidden = current.order.filter(id => shown.includes(id) && current.hidden.includes(id));

    /* ---------------------------------- GRILLE ---------------------------------- */

    const [width, setWidth] = useState(0);
    const [measures, setMeasures] = useState<Partial<Record<T, { height: number; width: number }>>>({});
    const heights = useMemo(() => {
        const result: Partial<Record<T, number>> = {};
        (Object.keys(measures) as T[]).forEach(id => { result[id] = measures[id]!.height; });
        return result;
    }, [measures]);
    const grid = width > 0 ? gridRects(gridRows(blocks, limits), heights, width, EDITOR_GAP) : null;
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

    const onMeasure = useCallback((id: T, height: number, measuredWidth: number) => {
        setMeasures(previous => {
            const old = previous[id];
            if (old?.height === height && old.width === measuredWidth) return previous;
            return { ...previous, [id]: { height, width: measuredWidth } };
        });
    }, []);

    const onDragMove = (id: T, centerX: number, centerY: number) => {
        const target = gridDropTarget(
            blocks,
            { id, ownSize: layout.sizes[id], allowed: sizesOf(id), center: { x: centerX, y: centerY } },
            { heights, width, gap: EDITOR_GAP, limits },
        );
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

    const [openBlock, setOpenBlock] = useState<T | null>(null);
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

    const hide = (id: T) => onChange({ ...layout, ...setItemVisible(layout, id, false) });
    const show = (id: T) => onChange({ ...layout, ...setItemVisible(layout, id, true) });
    const setSize = (id: T, size: BlockSize) => onChange({ ...layout, sizes: { ...layout.sizes, [id]: size } });
    // déplacer d'une place parmi les blocs de la grille (lecteur d'écran, et sans glisser)
    const shift = (id: T, delta: number) => {
        const index = blockIds.indexOf(id);
        if (index < 0) return;
        onChange({ ...layout, order: moveItem(layout.order, blockIds, id, index + delta) });
    };

    /* ----------------------------------- TAILLE ---------------------------------- */

    // menu des tailles ouvert (bloc et bouton qui l'a ouvert) ; gardé pendant sa disparition, pour qu'il ne bouge pas
    const [sizeMenu, setSizeMenu] = useState<{ id: T; anchor: ScreenRect | null; visible: boolean } | null>(null);
    // le bouton de taille d'un bloc (aucun s'il n'a qu'une taille) : un appui, court ou long, ouvre le menu de ses tailles
    const sizeHandleOf = (id: T): SizeHandleProps | undefined => {
        if (sizeSpec.steps(id).length < 2) return undefined;
        return {
            label: t("blockSize"),
            value: sizeSpec.label(id, sizeSpec.current(current, id)),
            onOpen: anchor => setSizeMenu({ id, anchor, visible: true }),
        };
    };
    const closeSizeMenu = () => setSizeMenu(menu => menu && { ...menu, visible: false });
    const openSheet = (id: T) => showSheet(() => setOpenBlock(id));

    return (
        <View style={styles.editor}>
            {/* modèles de départ */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presets}>
                {presets.map(preset => {
                    const selected = isPreset(layout, preset.layout());
                    return (
                        <Pressable
                            key={preset.id}
                            testID={testIDs.card + 'Preset' + preset.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            onPress={() => onChange(preset.layout())}
                            style={[styles.preset, { backgroundColor: selected ? colours.selected : colours.surface }, selected && surfaces.selected]}
                        >
                            <Text style={[subTitle2, { color: selected ? colours.text : colours.secondaryText }]}>{preset.label}</Text>
                        </Pressable>
                    );
                })}
            </ScrollView>

            {/* la carte, en grand */}
            <View testID={testIDs.card + 'Editor'} style={[surfaces.card, styles.card, { backgroundColor: colours.card }]}>
                {props.header}
                <View style={styles.row}>
                    {props.renderLeading?.({ current, openSheet, sizeHandleOf })}
                    <Animated.View
                        testID={testIDs.card + 'Grid'}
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
                                testIDPrefix={testIDs.block}
                                onMeasure={onMeasure}
                                onDragStart={() => onDraggingChange(true)}
                                onDragMove={onDragMove}
                                onDrop={onDrop}
                                onHide={hide}
                                onPress={openSheet}
                                sizeHandle={sizeHandleOf(id)}
                                minHeight={props.stretchRows ? grid?.rects[id]?.rowHeight : undefined}
                            >
                                {renderBlock(id, size, grid?.rects[id]?.rowHeight)}
                            </DetailGridCard>
                        ))}
                    </Animated.View>
                </View>
            </View>
            <Text style={[subTitle2, { color: colours.secondaryText }]}>{t("chargeCardEditorHint")}</Text>
            <Button
                testID={'add' + blockPrefix + 'Button'}
                text={t("addBlock")}
                icon="add"
                iconPosition="start"
                disabled={hidden.length === 0}
                onPress={() => showSheet(() => setIsAddOpen(true))}
                buttonStyle={theme.buttons.neutral}
            />

            <AddCardSheet
                testID={'add' + blockPrefix + 'Sheet'}
                itemTestIDPrefix={'show' + blockPrefix}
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
            <SizeMenu
                testID={testIDs.block + 'SizeMenu'}
                visible={sizeMenu?.visible ?? false}
                anchor={sizeMenu?.anchor ?? null}
                options={sizeMenu ? sizeSpec.steps(sizeMenu.id).map(step => ({ value: step, label: sizeSpec.label(sizeMenu.id, step) })) : []}
                value={sizeMenu ? sizeSpec.current(layout, sizeMenu.id) : null}
                onSelect={step => {
                    if (sizeMenu) onChange(sizeSpec.apply(layout, sizeMenu.id, step));
                    closeSizeMenu();
                }}
                onClose={closeSizeMenu}
            />
            <BottomSheet testID={testIDs.block + 'Sheet'} title={openBlock ? labelOf(openBlock) : ''} visible={openBlock !== null} onClose={closeSheets}>
                {openBlock !== null && (
                    <BlockSettings
                        size={current.sizes[openBlock]}
                        sizes={sizesOf(openBlock)}
                        testIDPrefix={testIDs.block}
                        extra={props.renderSheetExtra?.(openBlock, current)}
                        // l'anneau, hors de la grille, ne se déplace pas
                        canMove={blockIds.includes(openBlock)}
                        isFirst={blockIds.indexOf(openBlock) === 0}
                        isLast={blockIds.indexOf(openBlock) === blockIds.length - 1}
                        onSize={size => setSize(openBlock, size)}
                        onShift={delta => shift(openBlock, delta)}
                        onHide={() => {
                            hide(openBlock);
                            closeSheets();
                        }}
                    />
                )}
            </BottomSheet>
        </View>
    );
}

type BlockSettingsProps = {
    readonly size: BlockSize;
    readonly sizes: readonly BlockSize[];
    readonly testIDPrefix: string;
    readonly extra?: React.ReactNode;
    readonly canMove: boolean;
    readonly isFirst: boolean;
    readonly isLast: boolean;
    readonly onSize: (size: BlockSize) => void;
    readonly onShift: (delta: number) => void;
    readonly onHide: () => void;
};

/** Réglages d'un bloc : réglages propres, taille (celles qui ont du sens), déplacer d'une place, masquer. */
function BlockSettings(props: BlockSettingsProps): React.JSX.Element {
    const { size, sizes, testIDPrefix, extra, canMove, isFirst, isLast, onSize, onShift, onHide } = props;
    const theme = useTheme();
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);

    return (
        <View style={styles.sheet}>
            {extra}
            {sizes.length > 1 && (
                <View style={styles.sheetGroup}>
                    <Text style={[textBody, { color: colours.text }]}>{t("blockSize")}</Text>
                    <Segments
                        testID={testIDPrefix + 'Size'}
                        // du plus petit au plus grand
                        options={(['small', 'medium', 'large'] as const).filter(value => sizes.includes(value)).map(value => ({ value, label: t(SIZE_KEYS[value]) }))}
                        value={size}
                        onChange={onSize}
                    />
                </View>
            )}
            {canMove && (
                <View style={styles.sheetButtons}>
                    <View style={styles.sheetButton}>
                        <Button testID={testIDPrefix + 'MoveUp'} text={t("moveUp")} icon="arrow-upward" iconPosition="start" disabled={isFirst} onPress={() => onShift(-1)} buttonStyle={theme.buttons.neutral} />
                    </View>
                    <View style={styles.sheetButton}>
                        <Button testID={testIDPrefix + 'MoveDown'} text={t("moveDown")} icon="arrow-downward" iconPosition="start" disabled={isLast} onPress={() => onShift(1)} buttonStyle={theme.buttons.neutral} />
                    </View>
                </View>
            )}
            <Button testID={testIDPrefix + 'Hide'} text={t("hideBlock")} icon="visibility-off" iconPosition="start" onPress={onHide} buttonStyle={theme.buttons.neutral} />
        </View>
    );
}

/** Un groupe de réglages d'une feuille : titre et choix. */
export function SheetGroup({ title, children }: { readonly title: string; readonly children: React.ReactNode }): React.JSX.Element {
    const colours = useHistoryColours();
    return (
        <View style={styles.sheetGroup}>
            <Text style={[textBody, { color: colours.text }]}>{title}</Text>
            {children}
        </View>
    );
}

type SegmentsProps<T extends string> = {
    readonly testID: string;
    readonly options: readonly { value: T; label: string }[];
    readonly value: T;
    readonly onChange: (value: T) => void;
};

export function Segments<T extends string>({ testID, options, value, onChange }: SegmentsProps<T>): React.JSX.Element {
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
        gap: cardSpacing.gap,
        padding: cardSpacing.inset - 4,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacerM,
    },
    grid: {
        flex: 1,
    },
    column: {
        gap: EDITOR_GAP,
    },
    hidden: {
        opacity: 0,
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

export default BlockGridEditor;
