import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Switch, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePreventRemove, useTheme } from "@react-navigation/native";
import Icon from "react-native-vector-icons/MaterialIcons";
import MainContext from "../../../../lib/Contexts/MainContext";
import commonStyles from "../../../../lib/graphics/commonStyle";
import Text from "../../../../screen/Common/CustomText";
import ChargesMonthView from "../../../../lib/appPreferences/interface/chargesMonthView";
import { PRIMARY_COLOUR } from "../../../kelec-model/lib/colours";
import PageHeader from "../../../kelec-model/view/PageHeader";
import Button from "../../../kelec-model/view/Button";
import GlassButton from "../../../kelec-model/view/GlassButton";
import Segments from "../../../kelec-model/view/Segments";
import ReorderableList, { ReorderableItem } from "../../../kelec-model/view/ReorderableList";
import { spacerM, spacerS, spacerXXL } from "../../../kelec-model/view/Spacers";
import { textBody } from "../../../kelec-model/view/Titles";
import { cardSpacing, surfaces } from "../../../kelec-model/view/surfaces";
import { useTariffSettings } from "../../../kelec-charge-cost";
import {
    CHARGE_BLOCKS, CHARGE_V2G_BLOCKS, ChargeBlockId, ItemsLayout, MONTH_STATS, MonthStatId, SummaryItemId, defaultChargesHistoryLayout,
} from "../../models/ChargesHistoryLayout";
import { useChargesHistoryLayoutDraft } from "../../controllers/useChargesHistoryLayoutDraft";
import { useLeaveLayoutEditor } from "../../controllers/useLeaveLayoutEditor";
import { useChargesHistory } from "../../controllers/ChargesHistoryProvider";
import { useChargesYearSummary } from "../../controllers/useChargesYearSummary";
import { useChargeCosts } from "../../controllers/useChargeCosts";
import ChargeCostsContext from "../../controllers/ChargeCostsContext";
import ChargesLayoutContext from "../../controllers/ChargesLayoutContext";
import { groupChargeMonths, sortByStartDate } from "../../services/chargeMonths";
import { isDefaultItems, moveItem, setItemVisible } from "../../services/itemsLayout";
import { stepTextScale } from "../../services/chargesHistoryLayout";
import { useHistoryColours } from "../historyColours";
import ChargeCardEditor from "./ChargeCardEditor";
import SummaryCardEditor from "./SummaryCardEditor";
import SaveLayoutFooter from "./SaveLayoutFooter";
import { summaryShownItems } from "../../services/summaryCard";
import ChargeMonthSection from "../month/ChargeMonthSection";

type Props = {
    readonly onBack: () => void;
};

type MonthViewChoice = ChargesMonthView | 'none';

/**
 * Personnalisation de l'historique (route `CHARGES_HISTORY_LAYOUT_ROUTE`) : d'abord les cartes affichées (bilan,
 * regroupement par mois), puis, pour chaque carte, un aperçu en direct et ses éléments (afficher, réordonner).
 * Les changements sont un brouillon, visible dans les aperçus : « Enregistrer » l'applique à l'historique (commun à toutes les
 * voitures), et quitter avec des changements demande quoi en faire (`useLeaveLayoutEditor`).
 */
function ChargesHistoryLayoutView({ onBack }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const { layout, view, update, setView, isDirty, save } = useChargesHistoryLayoutDraft();
    const [isDragging, setIsDragging] = useState(false);

    // le retour part une fois l'écran « libéré » (rendu avec `isLeaving`) : tant qu'il y a des changements, il est retenu,
    // aussi pour le geste d'iOS et la touche retour d'Android
    const [isLeaving, setIsLeaving] = useState(false);
    const { saveAndLeave, requestLeave } = useLeaveLayoutEditor({ isDirty, save, leave: () => setIsLeaving(true) });
    usePreventRemove(isDirty && !isLeaving, requestLeave);
    const goBack = useRef(onBack);
    goBack.current = onBack;
    useEffect(() => {
        if (isLeaving) goBack.current();
    }, [isLeaving]);

    // aperçus : les vraies cartes, avec les charges de la voiture (la plus récente, son mois, le bilan de son année)
    const { vin, history, costOverrides, profileAssignments, dcThresholdKw } = useChargesHistory();
    const [tariffSettings] = useTariffSettings(vin);
    const costs = useChargeCosts(tariffSettings, costOverrides, profileAssignments);
    const charges = useMemo(() => sortByStartDate(history.getCharges(), true), [history]);
    const yearSummary = useChargesYearSummary(charges, costs?.costOf ?? null, dcThresholdKw);
    const latestMonth = useMemo(() => groupChargeMonths(charges, 1)[0], [charges]);
    const hasV2G = useMemo(() => charges.some(charge => charge.isV2G), [charges]);
    // coût proposé s'il y a des tarifs ou des prix saisis
    const hasCosts = costs !== null;

    const reorderProps = {
        moveUpLabel: t("moveUp"),
        moveDownLabel: t("moveDown"),
        onDragStateChange: setIsDragging,
    };

    /** Actions d'une liste d'éléments de la personnalisation (`key`), limitée aux éléments proposés (`shown`). */
    const itemsActions = <K extends 'monthHeader', T extends string>(key: K, shown: readonly T[]) => ({
        onToggle: (id: T, visible: boolean) => update(current => ({
            ...current,
            [key]: setItemVisible(current[key] as unknown as ItemsLayout<T>, id, visible),
        })),
        onMove: (id: T, toIndex: number) => update(current => {
            const items = current[key] as unknown as ItemsLayout<T>;
            return { ...current, [key]: { ...items, order: moveItem(items.order, shownInOrder(items, shown), id, toIndex) } };
        }),
    });

    /* --------------------------------- BILAN --------------------------------- */

    const summaryLabelKeys: Record<SummaryItemId, string> = {
        chart: "summaryChart",
        count: "totalChargesCount",
        time: "totalChargingTime",
        energy: "totalEnergyCharged",
        cost: "totalCost",
        kwhPrice: "averageKwhPrice",
        acDc: "acDcSplit",
        averageEnergy: "averageChargeEnergy",
        averageTime: "averageChargeTime",
        averagePower: "averagePowerLabel",
        averageLevelDelta: "averageLevelDelta",
    };

    /* ------------------------------ EN-TÊTE DU MOIS ------------------------------ */

    const monthStats: readonly MonthStatId[] = hasCosts ? MONTH_STATS : MONTH_STATS.filter(id => id !== 'cost');
    const monthLabels: Record<MonthStatId, ReorderableItem<MonthStatId>> = {
        energy: { id: 'energy', label: t("summaryEnergy"), icon: 'battery-3-bar' },
        time: { id: 'time', label: t("summaryTime"), icon: 'schedule' },
        cost: { id: 'cost', label: t("chargeCost"), icon: 'payments' },
    };
    const monthViewChoice: MonthViewChoice = layout.monthContent.showDays ? view : 'none';
    const chooseMonthView = (choice: MonthViewChoice) => {
        update(current => ({ ...current, monthContent: { ...current.monthContent, showDays: choice !== 'none' } }));
        if (choice !== 'none') setView(choice);
    };

    /* ------------------------------ CARTE D'UNE CHARGE ------------------------------ */

    // blocs proposés : pas d'éléments V2G sans session V2G, pas de coût sans tarif ni prix saisi
    const chargeBlocks: readonly ChargeBlockId[] = CHARGE_BLOCKS.filter(id =>
        (hasV2G || !CHARGE_V2G_BLOCKS.includes(id)) && (hasCosts || id !== 'cost'));
    const chargeLabelKeys: Record<ChargeBlockId, string> = {
        gauge: "chargeLevelGauge",
        period: "date",
        levels: "detailCardLevels",
        length: "summaryTime",
        energy: "summaryEnergy",
        levelDelta: "addedPercentage",
        power: "averagePowerLabel",
        v2gCharged: "v2gEnergyCharged",
        v2gDischarged: "v2gEnergyReturned",
        v2gBalance: "v2gBalance",
        cost: "chargeCost",
        mileage: "mileageAtChargeStart",
    };

    const listOf = <T extends string>(items: ItemsLayout<T>, shown: readonly T[], labels: Record<T, ReorderableItem<T>>) =>
        shownInOrder(items, shown).map(id => labels[id]);

    return (
        <SafeAreaView
            testID="chargesHistoryLayoutView"
            // gauche / droite : en paysage, l'encoche ou la caméra sont sur un côté
            edges={['top', 'left', 'right']}
            style={[commonStyles.flex, { backgroundColor: colours.background }]}
        >
            <PageHeader
                title={t("customizeHistory")}
                onBack={requestLeave}
                backTestID="chargesHistoryLayoutBackButton"
            />
            <ChargeCostsContext.Provider value={costs}>
              <ChargesLayoutContext.Provider value={layout}>
                <ScrollView
                    // « always » et non « automatic » : iOS n'ajoute la marge de la barre d'onglets que si la liste peut défiler ;
                    // le défilement coupé pendant un glissement la retirait, et tout le contenu sautait vers le bas
                    contentInsetAdjustmentBehavior="always"
                    scrollEnabled={!isDragging}
                    contentContainerStyle={styles.content}
                >
                    {/* premier niveau : les cartes de l'historique */}
                    <Section title={t("display")}>
                        <View style={[styles.card, { backgroundColor: colours.card }]}>
                            <SwitchRow
                                testID="layoutShowSummary"
                                icon="bar-chart"
                                label={t("showSummaryCard")}
                                value={layout.showSummary}
                                onValueChange={value => update(current => ({ ...current, showSummary: value }))}
                            />
                            <Divider />
                            <SwitchRow
                                testID="layoutGroupByMonth"
                                icon="calendar-view-month"
                                label={t("groupByMonth")}
                                value={layout.groupByMonth}
                                onValueChange={value => update(current => ({ ...current, groupByMonth: value }))}
                            />
                            <Divider />
                            <TextSizeRow
                                label={t("cardTextSize")}
                                scale={layout.textScale}
                                onChange={textScale => update(current => ({ ...current, textScale }))}
                            />
                        </View>
                    </Section>

                    {layout.showSummary && (
                        <Section title={t("chargesSummaryTitle")} testID="layoutSummarySection">
                            {charges.length > 0 && (
                                <SummaryCardEditor
                                    summary={yearSummary}
                                    layout={layout.summary}
                                    shown={summaryShownItems(hasCosts)}
                                    labelOf={id => t(summaryLabelKeys[id])}
                                    onChange={summary => update(current => ({ ...current, summary }))}
                                    onDraggingChange={setIsDragging}
                                />
                            )}
                        </Section>
                    )}

                    {layout.groupByMonth && (
                        <Section title={t("monthCardSettings")} testID="layoutMonthSection">
                            <View style={[styles.card, styles.cardContent, { backgroundColor: colours.card }]}>
                                <Text style={[textBody, { color: colours.text }]}>{t("monthView")}</Text>
                                <Segments<MonthViewChoice>
                                    testID="layoutMonthView"
                                    options={[
                                        { value: 'calendar', label: t("calendarView") },
                                        { value: 'list', label: t("listView") },
                                        { value: 'none', label: t("noMonthView") },
                                    ]}
                                    value={monthViewChoice}
                                    onChange={chooseMonthView}
                                />
                            </View>
                            {layout.monthContent.showDays && (
                                <View style={[styles.card, { backgroundColor: colours.card }]}>
                                    <SwitchRow
                                        testID="layoutMonthToggle"
                                        icon="swap-horiz"
                                        label={t("showMonthViewToggle")}
                                        value={layout.monthContent.showToggle}
                                        onValueChange={value => update(current => ({
                                            ...current,
                                            monthContent: { ...current.monthContent, showToggle: value },
                                        }))}
                                    />
                                </View>
                            )}
                            {latestMonth && (
                                <Preview bleed>
                                    <ChargeMonthSection month={latestMonth} expanded onToggle={() => { }} withoutCharges previewView={view} />
                                </Preview>
                            )}
                            <View style={[styles.card, { backgroundColor: colours.card }]}>
                                <SwitchRow
                                    testID="layoutMonthCount"
                                    icon="bolt"
                                    label={t("monthChargesCount")}
                                    value={layout.monthHeader.showCount}
                                    onValueChange={value => update(current => ({ ...current, monthHeader: { ...current.monthHeader, showCount: value } }))}
                                />
                                <Divider />
                                <ReorderableList
                                    testID="layoutMonth"
                                    items={listOf(layout.monthHeader, monthStats, monthLabels)}
                                    hidden={layout.monthHeader.hidden}
                                    {...itemsActions('monthHeader', monthStats)}
                                    {...reorderProps}
                                />
                            </View>
                            <ResetButton
                                testID="layoutMonthReset"
                                visible={!layout.monthHeader.showCount || !isDefaultItems(layout.monthHeader, MONTH_STATS, monthStats)}
                                label={t("resetDetailLayout")}
                                onPress={() => update(current => ({
                                    ...current,
                                    monthHeader: { ...defaultChargesHistoryLayout().monthHeader },
                                }))}
                                buttonStyle={theme.buttons.neutral}
                            />
                        </Section>
                    )}

                    <Section title={t("chargeCardSettings")} testID="layoutChargeSection">
                        {charges.length > 0 && (
                            <ChargeCardEditor
                                charge={charges[0]}
                                layout={layout.charge}
                                shown={chargeBlocks}
                                labelOf={id => t(chargeLabelKeys[id])}
                                onChange={charge => update(current => ({ ...current, charge }))}
                                onDraggingChange={setIsDragging}
                            />
                        )}
                    </Section>
                </ScrollView>
              </ChargesLayoutContext.Provider>
            </ChargeCostsContext.Provider>
            <SaveLayoutFooter onSave={saveAndLeave} />
        </SafeAreaView>
    );
}

/** Éléments proposés, dans l'ordre de la personnalisation. */
function shownInOrder<T extends string>(items: ItemsLayout<T>, shown: readonly T[]): T[] {
    return items.order.filter(id => shown.includes(id));
}

function Section({ title, testID, children }: { readonly title: string; readonly testID?: string; readonly children: React.ReactNode }): React.JSX.Element {
    const colours = useHistoryColours();
    return (
        <View testID={testID} style={styles.section}>
            <Text style={[surfaces.sectionTitle, { color: colours.text }]}>{title}</Text>
            {children}
        </View>
    );
}

/**
 * Aperçu en direct d'une carte de l'historique : la vraie carte, rendue inerte (ni touche, ni lecteur d'écran).
 * `bleed` : la carte a déjà ses marges de liste (`surfaces.listCard`), on les reprend sur celles de la page.
 */
function Preview({ bleed = false, children }: { readonly bleed?: boolean; readonly children: React.ReactNode }): React.JSX.Element {
    return (
        <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={bleed && styles.bleed}
        >
            {children}
        </View>
    );
}

function Divider(): React.JSX.Element {
    const colours = useHistoryColours();
    return <View style={[surfaces.divider, styles.divider, { backgroundColor: colours.separator }]} />;
}

type SwitchRowProps = {
    readonly testID: string;
    readonly icon: string;
    readonly label: string;
    readonly value: boolean;
    readonly onValueChange: (value: boolean) => void;
};

function SwitchRow({ testID, icon, label, value, onValueChange }: SwitchRowProps): React.JSX.Element {
    const colours = useHistoryColours();
    return (
        <View style={styles.switchRow}>
            <Icon name={icon} size={20} color={colours.secondaryText} style={styles.rowIcon} />
            <Text style={[textBody, styles.rowLabel, { color: colours.text }]}>{label}</Text>
            {/* iOS : Switch s'aligne en haut par défaut (alignSelf: 'flex-start' dans React Native) */}
            <Switch testID={testID} accessibilityLabel={label} value={value} onValueChange={onValueChange} trackColor={{ true: PRIMARY_COLOUR }} style={styles.switch} />
        </View>
    );
}

type TextSizeRowProps = {
    readonly label: string;
    readonly scale: number;
    readonly onChange: (scale: number) => void;
};

/** Taille des textes et des icônes des cartes, par-dessus celle du système : un cran de moins ou de plus. */
function TextSizeRow({ label, scale, onChange }: TextSizeRowProps): React.JSX.Element {
    const colours = useHistoryColours();
    return (
        <View style={styles.switchRow}>
            <Icon name="format-size" size={20} color={colours.secondaryText} style={styles.rowIcon} />
            <Text style={[textBody, styles.rowLabel, { color: colours.text }]}>{label}</Text>
            {([-1, 1] as const).map(step => {
                const next = stepTextScale(scale, step);
                return (
                    <GlassButton
                        key={step}
                        testID={step < 0 ? 'layoutTextSmaller' : 'layoutTextBigger'}
                        icon={step < 0 ? 'text-decrease' : 'text-increase'}
                        iconSize={22}
                        disabled={next === null}
                        onPress={() => next !== null && onChange(next)}
                        glassStyle={styles.sizeButton}
                        fallbackStyle={[styles.sizeButton, { backgroundColor: colours.surface }]}
                    />
                );
            })}
        </View>
    );
}

type ResetButtonProps = {
    readonly testID: string;
    readonly visible: boolean;
    readonly label: string;
    readonly onPress: () => void;
    readonly buttonStyle: React.ComponentProps<typeof Button>['buttonStyle'];
};

/** « Disposition par défaut » d'une carte, seulement si elle a été changée. */
function ResetButton({ testID, visible, label, onPress, buttonStyle }: ResetButtonProps): React.JSX.Element | null {
    if (!visible) return null;
    return <Button testID={testID} text={label} icon="restore" iconPosition="start" onPress={onPress} buttonStyle={buttonStyle} />;
}

const styles = StyleSheet.create({
    content: {
        padding: cardSpacing.inset,
        paddingBottom: spacerXXL,
        gap: cardSpacing.gap * 2,
    },
    section: {
        gap: spacerM,
    },
    card: {
        ...surfaces.card,
        paddingHorizontal: cardSpacing.inset,
        paddingVertical: 4,
    },
    cardContent: {
        paddingVertical: cardSpacing.inset,
        gap: spacerM,
    },
    bleed: {
        marginHorizontal: -cardSpacing.inset,
        // la carte de liste a déjà son espace en dessous
        marginBottom: -cardSpacing.gap,
    },
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerM,
        minHeight: 52,
    },
    rowIcon: {
        width: 20,
        textAlign: 'center',
    },
    switch: {
        alignSelf: 'center',
    },
    rowLabel: {
        flex: 1,
        flexWrap: 'wrap',
    },
    divider: {
        marginLeft: 20 + spacerM,
    },
    sizeButton: {
        ...surfaces.pill,
        padding: spacerS + 3,
    },
});

export default ChargesHistoryLayoutView;
