import { useCallback, useContext, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import MainContext from "../../../../lib/Contexts/MainContext";
import {
    BlockSize, SUMMARY_BLOCK_SIZES, SUMMARY_CARD_PRESETS, SUMMARY_CARD_PRESET_IDS, SummaryCardLayout, SummaryItemId,
} from "../../models/ChargesHistoryLayout";
import { useChargesYearSummary } from "../../controllers/useChargesYearSummary";
import { isSameBlocks } from "../../services/blockGrid";
import { SUMMARY_ROW_LIMITS, summaryBlocks } from "../../services/summaryCard";
import { SummaryBlock } from "../summary/SummaryBlocks";
import { useHistoryColours } from "../historyColours";
import { surfaces } from "../../../kelec-model/view/surfaces";
import { SummaryHeader } from "../summary/ChargesYearSummaryCard";
import BlockGridEditor, { SIZE_KEYS } from "./BlockGridEditor";

type Props = {
    /** Bilan de l'aperçu (l'année la plus récente). */
    readonly summary: ReturnType<typeof useChargesYearSummary>;
    readonly layout: SummaryCardLayout;
    /** Blocs proposés (sans le coût ni le prix du kWh s'il n'y a ni tarif ni prix saisi). */
    readonly shown: readonly SummaryItemId[];
    readonly labelOf: (id: SummaryItemId) => string;
    readonly onChange: (layout: SummaryCardLayout) => void;
    readonly onDraggingChange: (dragging: boolean) => void;
};

const PRESET_KEYS = { detailed: "presetDetailed", compact: "presetCompact", chart: "summaryChart" } as const;
const noop = () => undefined;

/** Éditeur du bilan (`BlockGridEditor`), sur le bilan de l'année la plus récente, sous son en-tête. */
function SummaryCardEditor({ summary, layout, shown, labelOf, onChange, onDraggingChange }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);

    const blocksOf = useCallback((card: SummaryCardLayout) => summaryBlocks(card, shown), [shown]);
    const presets = useMemo(
        () => SUMMARY_CARD_PRESET_IDS.map(id => ({ id, label: languageHandler.getTranslation(PRESET_KEYS[id]), layout: SUMMARY_CARD_PRESETS[id] })),
        [languageHandler],
    );
    const sizes = (id: SummaryItemId) => (['small', 'medium', 'large'] as const).filter(size => SUMMARY_BLOCK_SIZES[id].includes(size));

    return (
        <BlockGridEditor
            layout={layout}
            shown={shown}
            blocksOf={blocksOf}
            limits={SUMMARY_ROW_LIMITS}
            sizesOf={id => SUMMARY_BLOCK_SIZES[id]}
            labelOf={labelOf}
            renderBlock={(id, size, rowHeight) => size === 'large' || rowHeight === undefined ? (
                // tel que sur la carte : les tuiles ont leur fond, les lignes et le graphique n'en ont pas
                <SummaryBlock controller={summary} id={id} size={size} onPressBar={noop} />
            ) : (
                // sur la carte, les tuiles d'une ligne ont toutes sa hauteur : leur fond s'étire jusqu'au bas de la ligne
                <View>
                    <View style={[styles.tileFill, { height: rowHeight, backgroundColor: colours.surface }]} />
                    <SummaryBlock controller={summary} id={id} size={size} onPressBar={noop} filled={false} />
                </View>
            )}
            presets={presets}
            isPreset={(card, preset) => isSameBlocks(card, preset, shown)}
            sizeMenu={{
                steps: sizes,
                current: (card, id) => card.sizes[id],
                apply: (card, id, step) => ({ ...card, sizes: { ...card.sizes, [id]: step as BlockSize } }),
                label: (_, step) => languageHandler.getTranslation(SIZE_KEYS[step as BlockSize]),
            }}
            stretchRows
            testIDs={{ card: 'summaryCard', block: 'summaryBlock' }}
            onChange={onChange}
            onDraggingChange={onDraggingChange}
            header={<SummaryHeader controller={summary} hasChart={visibleChart(layout, shown)} />}
        />
    );
}

const visibleChart = (layout: SummaryCardLayout, shown: readonly SummaryItemId[]) =>
    summaryBlocks(layout, shown).some(block => block.id === 'chart');

const styles = StyleSheet.create({
    tileFill: {
        ...surfaces.inset,
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
    },
});

export default SummaryCardEditor;
