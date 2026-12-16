import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native";
import commonStyles from "../../../lib/graphics/commonStyle";
import { useHistoryColours } from "./historyColours";
import { useContext, useEffect, useMemo, useRef } from "react";
import MainContext from "../../../lib/Contexts/MainContext";
import { SafeAreaView } from "react-native-safe-area-context";
import ChargesFiltersContext from "../controllers/ChargesFiltersContext";
import { useChargesHistoryController } from "../controllers/useChargesHistoryController";
import { useChargesHistory } from "../controllers/ChargesHistoryProvider";
import ChargeMonthSection from "./month/ChargeMonthSection";
import ChargesOptionsSheet from "./ChargesOptionsSheet";
import ActiveFiltersRow from "./ActiveFiltersRow";
import ChargesFiltersSheet from "./filters/ChargesFiltersSheet";
import PageHeader from "../../kelec-model/view/PageHeader";
import { LAYOUT_ICON } from "./layoutIcon";
import { hasAnyTariff, useTariffSettings } from "../../kelec-charge-cost";
import ChargeCostsContext from "../controllers/ChargeCostsContext";
import { useChargeCosts } from "../controllers/useChargeCosts";
import OpenChargeContext from "../controllers/OpenChargeContext";
import SetTariffBanner from "./SetTariffBanner";
import ChargesYearSummaryCard from "./summary/ChargesYearSummaryCard";
import { useChargesYearSummary } from "../controllers/useChargesYearSummary";
import { useScrollToMonth } from "../controllers/useScrollToMonth";
import { CHARGES_HISTORY_FEEDBACK, FeedbackPrompt } from "../../kelec-feedback";
import { monthKeyOf } from "../services/chargeMonths";
import { ChargeMonth } from "../models/ChargeMonth";
import { ALL_YEARS } from "../models/ChargesYearSummary";
import Charge from "../models/Charge";
import ChargesLayoutContext from "../controllers/ChargesLayoutContext";
import { useChargesHistoryLayout } from "../controllers/useChargesHistoryLayout";
import { summaryBlocks, summaryShownItems } from "../services/summaryCard";
import ChargeMonthCharges from "./month/ChargeMonthCharges";

type Props = {
    readonly navigation: { goBack: () => void };
    /** Ouvre l'écran d'import (fourni par l'écran parent) ; absent : pas d'import. */
    readonly onImport?: () => void;
    /** Ouvre les tarifs de l'électricité de la voiture (fournis par l'écran parent) ; absent : pas d'accès aux tarifs. */
    readonly onOpenTariffs?: () => void;
    /** Ouvre le détail d'une charge (début de la charge) ; absent : pas de détail. */
    readonly onOpenCharge?: (chargeStartDate: string) => void;
    /** Ouvre la page de personnalisation de l'historique ; absent : pas d'accès. */
    readonly onCustomize?: () => void;
}

function ChargesHistoryView({ navigation, onImport, onOpenTariffs, onOpenCharge, onCustomize }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const { vin, history, importCharges, costOverrides, profileAssignments, dcThresholdKw, reloadDcThreshold } = useChargesHistory();

    // le modèle de la voiture (chargeur embarqué) a pu être modifié depuis le montage du Provider
    useEffect(() => {
        reloadDcThreshold();
    }, [reloadDcThreshold]);

    // tarifs de cette voiture, relus au retour des pages des tarifs
    const [tariffSettings] = useTariffSettings(vin);
    const openCharge = useMemo(
        () => onOpenCharge ? (charge: Charge) => onOpenCharge(charge.getStartDate().toISOString()) : null,
        [onOpenCharge],
    );
    const costs = useChargeCosts(tariffSettings, costOverrides, profileAssignments);

    const controller = useChargesHistoryController(history, costs, dcThresholdKw);
    const yearSummary = useChargesYearSummary(controller.selectedCharges, costs?.costOf ?? null, dcThresholdKw);
    const { months } = controller;
    // personnalisation (bilan, regroupement par mois, contenu des cartes), mise à jour au retour de sa page
    const { layout, isLoaded: isLayoutLoaded } = useChargesHistoryLayout();

    const listRef = useRef<FlatList<ChargeMonth>>(null);
    const onScrollToIndexFailed = useScrollToMonth(listRef, months, controller.focusRequest);

    // L'import n'est proposé que si l'écran parent sait l'ouvrir et que la source sait enregistrer.
    const openImport = onImport && importCharges
        ? () => {
            controller.closeOptions();
            onImport();
        }
        : undefined;

    const openTariffs = onOpenTariffs
        ? () => {
            controller.closeOptions();
            onOpenTariffs();
        }
        : undefined;

    const openCustomize = onCustomize
        ? () => {
            controller.closeOptions();
            onCustomize();
        }
        : undefined;

    // Aucun tarif : invitation à en définir un (pas pendant la lecture des tarifs). Les prix saisis à la main restent affichés.
    const shouldSuggestTariff = !!openTariffs && tariffSettings !== null && !hasAnyTariff(tariffSettings.profiles);

    return (
        <SafeAreaView
            style={[commonStyles.flex, { backgroundColor: colours.background }]}
            testID="ChargesView"
            // gauche / droite : en paysage, l'encoche ou la caméra sont sur un côté
            edges={['top', 'left', 'right']}
        >
            <ChargesFiltersContext.Provider value={controller.filtersController}>
                <ChargeCostsContext.Provider value={costs}>
                  <OpenChargeContext.Provider value={openCharge}>
                  <ChargesLayoutContext.Provider value={layout}>
                    <ChargesOptionsSheet
                        visible={controller.isOptionsOpen}
                        onClose={controller.closeOptions}
                        sortDesc={controller.sortDesc}
                        onToggleSort={controller.toggleSort}
                        onExport={controller.exportFilteredCharges}
                        onImport={openImport}
                        onOpenTariffs={openTariffs}
                        onCustomize={openCustomize}
                    />
                    {/* question sur le nouvel historique, à partir de la 10e ouverture */}
                    <FeedbackPrompt form={CHARGES_HISTORY_FEEDBACK} />
                    <ChargesFiltersSheet
                        visible={controller.isFiltersOpen}
                        onClose={controller.closeFilters}
                        appliedFilters={controller.filtersController.filters}
                        onApply={controller.confirmFilters}
                    />
                    <View>
                        <PageHeader
                            title={languageHandler.getTranslation("chargeHistory")}
                            onBack={() => navigation.goBack()}
                            // « Personnaliser l'affichage » aussi dans l'en-tête, collé aux options (comme la disposition du détail)
                            actions={[
                                ...(onCustomize ? [{ icon: LAYOUT_ICON, iconFamily: 'community' as const, onPress: onCustomize, testID: "customizeHistoryHeaderButton" }] : []),
                                { icon: "more-horiz", onPress: controller.openOptions, testID: "openModal" },
                            ]}
                        />
                        <ActiveFiltersRow onOpenFilters={controller.openFilters} />
                    </View>
                    {/* pas d'historique par défaut le temps de lire la personnalisation (déjà en mémoire, en général) */}
                    {isLayoutLoaded && <FlatList
                        ref={listRef}
                        data={months}
                        onScrollToIndexFailed={onScrollToIndexFailed}
                        // iOS : le contenu défile sous la barre d'onglets flottante, sans que le bas soit caché
                        contentInsetAdjustmentBehavior="automatic"
                        keyExtractor={(item) => item.monthYear}
                        contentContainerStyle={styles.listContent}
                        ListHeaderComponent={(
                            <>
                                {layout.showSummary && controller.selectedCharges.length > 0 && <ChargesYearSummaryCard
                                        summary={yearSummary}
                                        blocks={summaryBlocks(layout.summary, summaryShownItems(costs !== null))}
                                        onPressMonth={monthNumber => {
                                            if (yearSummary.period !== ALL_YEARS) controller.focusMonth(monthKeyOf(monthNumber, yearSummary.period));
                                        }}
                                    />}
                                {shouldSuggestTariff && <SetTariffBanner onPress={openTariffs} />}
                            </>
                        )}
                        renderItem={({ item: month }) => layout.groupByMonth
                            ? (
                                <ChargeMonthSection
                                    month={month}
                                    expanded={controller.expandedMonths.has(month.monthYear)}
                                    onToggle={controller.toggleMonth}
                                />
                            )
                            // sans regroupement : les charges du mois à la suite des autres, chacune dans sa carte
                            : <ChargeMonthCharges month={month} />}
                        onEndReached={controller.loadMoreMonths}
                        onEndReachedThreshold={0.5}
                        ListFooterComponent={controller.hasMoreMonths ? <ActivityIndicator size="large" color="#0000ff" /> : undefined}
                    />}
                  </ChargesLayoutContext.Provider>
                  </OpenChargeContext.Provider>
                </ChargeCostsContext.Provider>
            </ChargesFiltersContext.Provider>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    listContent: {
        paddingTop: 6,
        paddingBottom: 12,
    },
});

export default ChargesHistoryView;
