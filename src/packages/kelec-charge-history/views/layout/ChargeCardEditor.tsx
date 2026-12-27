import { useCallback, useContext, useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import MainContext from "../../../../lib/Contexts/MainContext";
import Charge from "../../models/Charge";
import {
    CHARGE_BLOCK_SIZES, CHARGE_CARD_PRESETS, CHARGE_CARD_PRESET_IDS, ChargeBlockId, BlockSize, ChargeCardLayout, ChargeGaugeStyle,
} from "../../models/ChargesHistoryLayout";
import {
    CHARGE_ROW_LIMITS, ResizeStep, applyResize, cardBlocks, currentStep, isSameCard, resizeSteps, showsRing,
} from "../../services/chargeCardGrid";
import { useHistoryColours } from "../historyColours";
import ChargeLevelRing from "../ChargeLevelRing";
import { useCardScale } from "../cardScale";
import { ChargeBlockPreview } from "../card/ChargeCardBlocks";
import SizeHandle from "../detail/SizeHandle";
import Segments from "../../../kelec-model/view/Segments";
import BlockGridEditor, { SIZE_KEYS, SheetGroup } from "./BlockGridEditor";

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

const RING_SIZE = 62;
const PRESET_KEYS = { detailed: "presetDetailed", compact: "presetCompact", minimal: "presetMinimal", bar: "presetBar" } as const;
const GAUGE_KEYS: Record<ChargeGaugeStyle, string> = { ring: "chargeLevelRing", bar: "chargeLevelBar" };

/**
 * Éditeur de la carte d'une charge (`BlockGridEditor`), sur la dernière charge. La jauge en anneau est à gauche des blocs :
 * touchée, elle ouvre ses réglages (style anneau / barre) ; son bouton de taille la fait passer à la barre.
 */
function ChargeCardEditor({ charge, layout, shown, labelOf, onChange, onDraggingChange }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const { size: scaled } = useCardScale();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);

    const blocksOf = useCallback((card: ChargeCardLayout) => cardBlocks(card, shown), [shown]);
    const presets = useMemo(
        () => CHARGE_CARD_PRESET_IDS.map(id => ({ id, label: languageHandler.getTranslation(PRESET_KEYS[id]), layout: CHARGE_CARD_PRESETS[id] })),
        [languageHandler],
    );
    const stepLabel = (id: ChargeBlockId, step: string) => {
        if (id === 'gauge') return t(GAUGE_KEYS[step === 'ring' ? 'ring' : 'bar']);
        return step === 'ring' ? '' : t(SIZE_KEYS[step as BlockSize]);
    };

    return (
        <BlockGridEditor
            layout={layout}
            shown={shown}
            blocksOf={blocksOf}
            limits={CHARGE_ROW_LIMITS}
            sizesOf={id => CHARGE_BLOCK_SIZES[id]}
            labelOf={labelOf}
            renderBlock={(id, size) => (
                <View style={[styles.block, { backgroundColor: colours.surface }]}>
                    <ChargeBlockPreview charge={charge} id={id} size={size} />
                </View>
            )}
            presets={presets}
            isPreset={(card, preset) => isSameCard(card, preset, shown)}
            sizeMenu={{
                steps: resizeSteps,
                current: currentStep,
                apply: (card, id, step) => applyResize(card, id, step as ResizeStep),
                label: stepLabel,
            }}
            testIDs={{ card: 'chargeCard', block: 'chargeBlock' }}
            onChange={onChange}
            onDraggingChange={onDraggingChange}
            renderLeading={({ current, openSheet, sizeHandleOf }) => {
                if (!showsRing(current) || !shown.includes('gauge')) return null;
                const ringSizeHandle = sizeHandleOf('gauge');
                return (
                    // centré sur la hauteur de la carte, comme dans l'historique
                    <View style={styles.ring}>
                        <Pressable
                            testID="chargeCardEditorRing"
                            accessibilityRole="button"
                            accessibilityLabel={labelOf('gauge')}
                            onPress={() => openSheet('gauge')}
                            style={[styles.block, { backgroundColor: colours.surface }]}
                        >
                            <ChargeLevelRing size={scaled(RING_SIZE)} startLevel={charge.getStartPercentage()} endLevel={charge.getEndPercentage()} isV2G={charge.isV2G} />
                        </Pressable>
                        {/* agrandi, l'anneau devient la barre */}
                        {ringSizeHandle && <SizeHandle {...ringSizeHandle} testID="sizeChargeCardEditorRing" />}
                    </View>
                );
            }}
            renderSheetExtra={(id, current) => id === 'gauge' && (
                <SheetGroup title={t("gaugeStyle")}>
                    <Segments
                        testID="chargeGaugeStyle"
                        options={(['ring', 'bar'] as const).map(value => ({ value, label: t(GAUGE_KEYS[value]) }))}
                        value={current.gauge}
                        onChange={gauge => onChange({ ...layout, gauge })}
                    />
                </SheetGroup>
            )}
        />
    );
}

const styles = StyleSheet.create({
    ring: {
        alignSelf: 'center',
    },
    // un bloc de l'éditeur : fond léger pour voir ce qui se déplace
    block: {
        borderRadius: 10,
        padding: 6,
    },
});

export default ChargeCardEditor;
