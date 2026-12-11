import { ActivityIndicator, FlatList, StyleSheet, View, useColorScheme } from "react-native";
import commonStyles from "../../../lib/graphics/commonStyle";
import { WHITE_COLOUR } from "../../kelec-model/lib/colours";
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
import { useTariffSettings } from "../../kelec-charge-cost";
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

type Props = {
    readonly navigation: { goBack: () => void };
    /** Ouvre l'écran d'import (fourni par l'écran parent) ; absent : pas d'import. */
    readonly onImport?: () => void;
    /** Ouvre les tarifs de l'électricité de la voiture (fournis par l'écran parent) ; absent : pas d'accès aux tarifs. */
    readonly onOpenTariffs?: () => void;
    /** Ouvre le détail d'une charge (début de la charge) ; absent : pas de détail. */
    readonly onOpenCharge?: (chargeStartDate: string) => void;
}

function ChargesHistoryView({ navigation, onImport, onOpenTariffs, onOpenCharge }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const { languageHandler } = useContext(MainContext);
    const { vin, history, importCharges, costOverrides, dcThresholdKw, reloadDcThreshold } = useChargesHistory();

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
    const costs = useChargeCosts(tariffSettings, costOverrides);

    const controller = useChargesHistoryController(history, costs, dcThresholdKw);
    const yearSummary = useChargesYearSummary(controller.selectedCharges);
    const { months } = controller;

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

    // Aucun tarif : invitation à en définir un (pas pendant la lecture des tarifs). Les prix saisis à la main restent affichés.
    const shouldSuggestTariff = !!openTariffs && tariffSettings !== null && tariffSettings.tariffs.length === 0;

    return (
        <SafeAreaView
            style={[commonStyles.flex, { backgroundColor: WHITE_COLOUR(isDarkMode), position: 'relative' }]}
            testID="ChargesView"
            // gauche / droite : en paysage, l'encoche ou la caméra sont sur un côté
            edges={['top', 'left', 'right']}
        >
            <ChargesFiltersContext.Provider value={controller.filtersController}>
                <ChargeCostsContext.Provider value={costs}>
                  <OpenChargeContext.Provider value={openCharge}>
                    <ChargesOptionsSheet
                        visible={controller.isOptionsOpen}
                        onClose={controller.closeOptions}
                        sortDesc={controller.sortDesc}
                        onToggleSort={controller.toggleSort}
                        onExport={controller.exportFilteredCharges}
                        onImport={openImport}
                        onOpenTariffs={openTariffs}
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
                            action={{ icon: "more-horiz", onPress: controller.openOptions, testID: "openModal" }}
                        />
                        <ActiveFiltersRow onOpenFilters={controller.openFilters} />
                        <View style={commonStyles.navSeparator}></View>
                    </View>
                    <FlatList
                        ref={listRef}
                        data={months}
                        onScrollToIndexFailed={onScrollToIndexFailed}
                        // iOS : le contenu défile sous la barre d'onglets flottante, sans que le bas soit caché
                        contentInsetAdjustmentBehavior="automatic"
                        keyExtractor={(item) => item.monthYear}
                        contentContainerStyle={styles.listContent}
                        ListHeaderComponent={(
                            <>
                                {controller.selectedCharges.length > 0 && <ChargesYearSummaryCard
                                        summary={yearSummary}
                                        onPressMonth={monthNumber => {
                                            if (yearSummary.period !== ALL_YEARS) controller.focusMonth(monthKeyOf(monthNumber, yearSummary.period));
                                        }}
                                    />}
                                {shouldSuggestTariff && <SetTariffBanner onPress={openTariffs} />}
                            </>
                        )}
                        renderItem={({ item: month }) => (
                            <ChargeMonthSection
                                month={month}
                                expanded={controller.expandedMonths.has(month.monthYear)}
                                onToggle={controller.toggleMonth}
                            />
                        )}
                        onEndReached={controller.loadMoreMonths}
                        onEndReachedThreshold={0.5}
                        ListFooterComponent={controller.hasMoreMonths ? <ActivityIndicator size="large" color="#0000ff" /> : undefined}
                    />
                  </OpenChargeContext.Provider>
                </ChargeCostsContext.Provider>
            </ChargesFiltersContext.Provider>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    listContent: {
        paddingTop: 15,
    },
});

export default ChargesHistoryView;
