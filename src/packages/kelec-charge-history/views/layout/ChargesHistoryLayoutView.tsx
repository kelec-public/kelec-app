import { useContext, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@react-navigation/native";
import Icon from "react-native-vector-icons/MaterialIcons";
import CommunityIcon from "react-native-vector-icons/MaterialCommunityIcons";
import MainContext from "../../../../lib/Contexts/MainContext";
import commonStyles from "../../../../lib/graphics/commonStyle";
import Text from "../../../../screen/Common/CustomText";
import ChargesMonthView from "../../../../lib/appPreferences/interface/chargesMonthView";
import { PRIMARY_COLOUR } from "../../../kelec-model/lib/colours";
import PageHeader from "../../../kelec-model/view/PageHeader";
import Button from "../../../kelec-model/view/Button";
import ReorderableList, { ReorderableItem } from "../../../kelec-model/view/ReorderableList";
import { spacerM, spacerXXL } from "../../../kelec-model/view/Spacers";
import { textBody } from "../../../kelec-model/view/Titles";
import { cardSpacing, surfaces } from "../../../kelec-model/view/surfaces";
import { useTariffSettings } from "../../../kelec-charge-cost";
import {
    CHARGE_ITEMS, CHARGE_V2G_ITEMS, ChargeItemId, ItemsLayout, MONTH_STATS, MonthStatId, SUMMARY_ITEMS,
    SummaryItemId, defaultChargesHistoryLayout,
} from "../../models/ChargesHistoryLayout";
import { useChargesHistoryLayout } from "../../controllers/useChargesHistoryLayout";
import { useChargesHistory } from "../../controllers/ChargesHistoryProvider";
import { useChargesMonthView } from "../../controllers/useChargesMonthView";
import { useChargesYearSummary } from "../../controllers/useChargesYearSummary";
import { useChargeCosts } from "../../controllers/useChargeCosts";
import ChargeCostsContext from "../../controllers/ChargeCostsContext";
import ChargesLayoutContext from "../../controllers/ChargesLayoutContext";
import { groupChargeMonths, sortByStartDate } from "../../services/chargeMonths";
import { isDefaultItems, moveItem, setItemVisible, visibleItems } from "../../services/itemsLayout";
import { useHistoryColours } from "../historyColours";
import BatteryPlusIcon from "../BatteryPlusIcon";
import ChargeCard from "../ChargeCard";
import ChargesYearSummaryCard from "../summary/ChargesYearSummaryCard";
import ChargeMonthSection from "../month/ChargeMonthSection";

type Props = {
    readonly onBack: () => void;
};

type MonthViewChoice = ChargesMonthView | 'none';

/**
 * Personnalisation de l'historique (route `CHARGES_HISTORY_LAYOUT_ROUTE`) : d'abord les cartes affichées (bilan,
 * regroupement par mois), puis, pour chaque carte, un aperçu en direct et ses éléments (afficher, réordonner).
 * Chaque changement est enregistré aussitôt et appliqué à l'historique (commun à toutes les voitures).
 */
function ChargesHistoryLayoutView({ onBack }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const { layout, update } = useChargesHistoryLayout();
    const { view, setView } = useChargesMonthView();
    const [isDragging, setIsDragging] = useState(false);

    // aperçus : les vraies cartes, avec les charges de la voiture (la plus récente, son mois, le bilan de son année)
    const { vin, history, costOverrides, profileAssignments } = useChargesHistory();
    const [tariffSettings] = useTariffSettings(vin);
    const costs = useChargeCosts(tariffSettings, costOverrides, profileAssignments);
    const charges = useMemo(() => sortByStartDate(history.getCharges(), true), [history]);
    const yearSummary = useChargesYearSummary(charges);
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
    const itemsActions = <K extends 'summary' | 'monthHeader' | 'charge', T extends string>(key: K, shown: readonly T[]) => ({
        onToggle: (id: T, visible: boolean) => update(current => ({
            ...current,
            [key]: setItemVisible(current[key] as unknown as ItemsLayout<T>, id, visible),
        })),
        onMove: (id: T, toIndex: number) => update(current => {
            const items = current[key] as unknown as ItemsLayout<T>;
            return { ...current, [key]: { ...items, order: moveItem(items.order, shownInOrder(items, shown), id, toIndex) } };
        }),
    });

    const resetItems = (key: 'summary' | 'monthHeader' | 'charge') => update(current => ({
        ...current,
        [key]: { ...current[key], order: [...defaultChargesHistoryLayout()[key].order], hidden: [] },
    }));

    /* --------------------------------- BILAN --------------------------------- */

    const summaryLabels: Record<SummaryItemId, ReorderableItem<SummaryItemId>> = {
        chart: { id: 'chart', label: t("summaryChart"), icon: 'bar-chart' },
        count: { id: 'count', label: t("totalChargesCount"), icon: 'bolt' },
        time: { id: 'time', label: t("totalChargingTime"), icon: 'schedule' },
        energy: { id: 'energy', label: t("totalEnergyCharged"), icon: 'battery-full' },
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

    const chargeItems: readonly ChargeItemId[] = CHARGE_ITEMS.filter(id =>
        (hasV2G || !CHARGE_V2G_ITEMS.includes(id)) && (hasCosts || id !== 'cost'));
    const chargeLabels: Record<ChargeItemId, ReorderableItem<ChargeItemId>> = {
        period: { id: 'period', label: t("date"), icon: 'event' },
        levels: { id: 'levels', label: t("detailCardLevels"), icon: <CommunityIcon name="ev-plug-type2" size={20} color={colours.secondaryText} /> },
        length: { id: 'length', label: t("summaryTime"), icon: 'schedule' },
        energy: { id: 'energy', label: t("summaryEnergy"), icon: 'battery-3-bar' },
        levelDelta: { id: 'levelDelta', label: t("addedPercentage"), icon: <BatteryPlusIcon color={colours.secondaryText} size={16} /> },
        power: { id: 'power', label: t("averagePowerLabel"), icon: <CommunityIcon name="diameter-variant" size={20} color={colours.secondaryText} /> },
        v2gCharged: { id: 'v2gCharged', label: t("summaryEnergy") + " (V2G)", icon: 'battery-3-bar' },
        v2gDischarged: { id: 'v2gDischarged', label: t("v2gEnergyReturned"), icon: 'house' },
        v2gBalance: { id: 'v2gBalance', label: t("v2gBalance"), icon: 'electric-car' },
        cost: { id: 'cost', label: t("chargeCost"), icon: 'payments' },
        mileage: { id: 'mileage', label: t("mileageAtChargeStart"), icon: 'speed' },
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
            <PageHeader title={t("customizeHistory")} onBack={onBack} backTestID="chargesHistoryLayoutBackButton" />
            <ChargeCostsContext.Provider value={costs}>
              <ChargesLayoutContext.Provider value={layout}>
                <ScrollView
                    contentInsetAdjustmentBehavior="automatic"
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
                        </View>
                    </Section>

                    {layout.showSummary && (
                        <Section title={t("chargesSummaryTitle")} testID="layoutSummarySection">
                            {charges.length > 0 && (
                                <Preview bleed>
                                    <ChargesYearSummaryCard summary={yearSummary} onPressMonth={() => { }} items={visibleItems(layout.summary)} />
                                </Preview>
                            )}
                            <View style={[styles.card, { backgroundColor: colours.card }]}>
                                <ReorderableList
                                    testID="layoutSummary"
                                    items={listOf(layout.summary, SUMMARY_ITEMS, summaryLabels)}
                                    hidden={layout.summary.hidden}
                                    {...itemsActions('summary', SUMMARY_ITEMS)}
                                    {...reorderProps}
                                />
                            </View>
                            <ResetButton
                                testID="layoutSummaryReset"
                                visible={!isDefaultItems(layout.summary, SUMMARY_ITEMS)}
                                label={t("resetDetailLayout")}
                                onPress={() => resetItems('summary')}
                                buttonStyle={theme.buttons.neutral}
                            />
                        </Section>
                    )}

                    {layout.groupByMonth && (
                        <Section title={t("monthCardSettings")} testID="layoutMonthSection">
                            {latestMonth && (
                                <Preview bleed>
                                    <ChargeMonthSection month={latestMonth} expanded onToggle={() => { }} maxCharges={1} />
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

                            <View style={[styles.card, styles.cardContent, { backgroundColor: colours.card }]}>
                                <Text style={[textBody, { color: colours.text }]}>{t("monthView")}</Text>
                                <MonthViewChoices
                                    value={monthViewChoice}
                                    onChange={chooseMonthView}
                                    labels={{ calendar: t("calendarView"), list: t("listView"), none: t("noMonthView") }}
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
                        </Section>
                    )}

                    <Section title={t("chargeCardSettings")} testID="layoutChargeSection">
                        {charges.length > 0 && (
                            <Preview>
                                <View style={[surfaces.card, styles.chargePreview, { backgroundColor: colours.card }]}>
                                    <ChargeCard charge={charges[0]} />
                                </View>
                            </Preview>
                        )}
                        <View style={[styles.card, { backgroundColor: colours.card }]}>
                            <SwitchRow
                                testID="layoutChargeRing"
                                icon="donut-large"
                                label={t("chargeLevelRing")}
                                value={layout.charge.showRing}
                                onValueChange={value => update(current => ({ ...current, charge: { ...current.charge, showRing: value } }))}
                            />
                            <Divider />
                            <ReorderableList
                                testID="layoutCharge"
                                items={listOf(layout.charge, chargeItems, chargeLabels)}
                                hidden={layout.charge.hidden}
                                {...itemsActions('charge', chargeItems)}
                                {...reorderProps}
                            />
                        </View>
                        <ResetButton
                            testID="layoutChargeReset"
                            visible={!layout.charge.showRing || !isDefaultItems(layout.charge, CHARGE_ITEMS, chargeItems)}
                            label={t("resetDetailLayout")}
                            onPress={() => update(current => ({ ...current, charge: { ...defaultChargesHistoryLayout().charge } }))}
                            buttonStyle={theme.buttons.neutral}
                        />
                    </Section>
                </ScrollView>
              </ChargesLayoutContext.Provider>
            </ChargeCostsContext.Provider>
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

type MonthViewChoicesProps = {
    readonly value: MonthViewChoice;
    readonly onChange: (value: MonthViewChoice) => void;
    readonly labels: Record<MonthViewChoice, string>;
};

const MONTH_VIEW_CHOICES: MonthViewChoice[] = ['calendar', 'list', 'none'];

/** Vue d'un mois déplié : calendrier, liste (barres par jour) ou aucune. */
function MonthViewChoices({ value, onChange, labels }: MonthViewChoicesProps): React.JSX.Element {
    const colours = useHistoryColours();
    return (
        <View style={[surfaces.segments, { backgroundColor: colours.surface }]}>
            {MONTH_VIEW_CHOICES.map(choice => {
                const selected = choice === value;
                return (
                    <Pressable
                        key={choice}
                        testID={'layoutMonthView' + choice}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => onChange(choice)}
                        style={[surfaces.segment, selected && [surfaces.selected, { backgroundColor: colours.selected }]]}
                    >
                        <Text style={[styles.segmentLabel, { color: selected ? colours.text : colours.secondaryText }]}>{labels[choice]}</Text>
                    </Pressable>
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
    chargePreview: {
        paddingVertical: 4,
        overflow: 'hidden',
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
    segmentLabel: {
        textAlign: 'center',
        fontSize: 13,
    },
});

export default ChargesHistoryLayoutView;
