import { cardSpacing, surfaces } from "../../../kelec-model/view/surfaces";
import { useContext, useMemo, useState } from "react";
import { Platform, ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import { Edge, SafeAreaView } from "react-native-safe-area-context";
import { usePreventRemove, useTheme } from "@react-navigation/native";
import MainContext from "../../../../lib/Contexts/MainContext";
import CarsViewContext from "../../../../lib/Contexts/CarsViewContext";
import commonStyles from "../../../../lib/graphics/commonStyle";
import Text from "../../../../screen/Common/CustomText";
import { PRIMARY_COLOUR } from "../../../kelec-model/lib/colours";
import PageHeader, { PageHeaderAction } from "../../../kelec-model/view/PageHeader";
import { LAYOUT_ICON } from "../layoutIcon";
import Button from "../../../kelec-model/view/Button";
import { spacerM, spacerXXL } from "../../../kelec-model/view/Spacers";
import { subTitle2 } from "../../../kelec-model/view/Titles";
import { Currency } from "../../../kelec-charge-cost";
import { ChargeDetailController, useChargeDetail } from "../../controllers/useChargeDetail";
import { useChargeDetailLayout } from "../../controllers/useChargeDetailLayout";
import { useLeaveLayoutEditor } from "../../controllers/useLeaveLayoutEditor";
import { useChargesHistory } from "../../controllers/ChargesHistoryProvider";
import Charge from "../../models/Charge";
import { DEFAULT_DETAIL_ORDER, DETAIL_CARD_SIZES, DetailCardId } from "../../models/ChargeDetailLayout";
import { useHistoryColours } from "../historyColours";
import ChargeDetailHero from "./ChargeDetailHero";
import ChargeDetailGrid from "./ChargeDetailGrid";
import { StatTile, useChargeStats } from "./ChargeStatTiles";
import ChargePriceCard from "./ChargePriceCard";
import ChargeEditView from "./ChargeEditView";
import DetailIcon from "./DetailIcon";
import AddCardSheet from "./AddCardSheet";
import SaveLayoutFooter from "../layout/SaveLayoutFooter";

type Props = {
    readonly chargeStartDate: string;
    readonly onBack: () => void;
    /** Ouvre les tarifs d'un profil de la voiture (fournis par l'écran parent) ; absent : pas de lien vers les tarifs. */
    readonly onOpenTariffs?: (profileId?: string) => void;
    /** Crée un profil de recharge (page fournie par l'écran parent) ; absent : pas de pastille d'ajout. */
    readonly onAddProfile?: () => void;
};

/**
 * Marge du bas du bouton fixé : sur iOS, la barre d'onglets flotte par-dessus l'écran et sa hauteur est dans la marge du bas ;
 * sur Android, l'écran s'arrête déjà au-dessus de la barre.
 */
const FOOTER_EDGES: Edge[] = Platform.OS === 'ios' ? ['bottom'] : [];

/**
 * Détail d'une charge (route `CHARGE_DETAIL_ROUTE`) : une grille de cartes (niveaux, chiffres, prix) que l'on peut déplacer
 * et masquer comme les widgets iOS (bouton « disposition » de l'en-tête, puis « Enregistrer » en bas), et le crayon qui passe en mode édition (`ChargeEditView`).
 */
function ChargeDetailView({ chargeStartDate, onBack, onOpenTariffs, onAddProfile }: Props): React.JSX.Element | null {
    const detail = useChargeDetail(chargeStartDate);
    const { charge, currency } = detail;
    if (!charge || !currency) return null;
    return (
        <ChargeDetailScreen
            chargeStartDate={chargeStartDate}
            charge={charge}
            currency={currency}
            detail={detail}
            onBack={onBack}
            onOpenTariffs={onOpenTariffs}
            onAddProfile={onAddProfile}
        />
    );
}

type ScreenProps = Props & {
    readonly charge: Charge;
    readonly currency: Currency;
    readonly detail: ChargeDetailController;
};

function ChargeDetailScreen({ chargeStartDate, charge, currency, detail, onBack, onOpenTariffs, onAddProfile }: ScreenProps): React.JSX.Element {
    const colours = useHistoryColours();
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const { dcThresholdKw, edits } = useChargesHistory();

    const stats = useChargeStats(charge);
    const statsKey = Object.keys(stats).join(',');
    // cartes que cette charge peut afficher (les tuiles V2G ou le kilométrage n'existent pas toujours)
    const available = useMemo(
        () => DEFAULT_DETAIL_ORDER.filter(id => id === 'levels' || id === 'price' || statsKey.split(',').includes(id)),
        [statsKey],
    );
    const layout = useChargeDetailLayout(available);

    const [isEditing, setIsEditing] = useState(false);
    const [isAddSheetOpen, setIsAddSheetOpen] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const { handleModalAnim } = useContext(CarsViewContext);

    const openAddSheet = () => {
        handleModalAnim(true);
        setIsAddSheetOpen(true);
    };
    const closeAddSheet = () => {
        handleModalAnim(false);
        setIsAddSheetOpen(false);
    };

    const cardLabel = (id: DetailCardId): string => {
        if (id === 'levels') return t("detailCardLevels");
        if (id === 'price') return t("chargeCost");
        return stats[id]?.label ?? id;
    };

    const renderCard = (id: DetailCardId): React.ReactNode => {
        if (id === 'levels') return <ChargeDetailHero charge={charge} isDC={charge.isDCCharge(dcThresholdKw)} isEdited={edits.isEdited(charge)} />;
        if (id === 'price') return (
            <ChargePriceCard charge={charge} currency={currency} detail={detail} onOpenTariffs={onOpenTariffs} onAddProfile={onAddProfile} />
        );
        const stat = stats[id];
        return stat ? <StatTile stat={stat} /> : null;
    };

    const { saveAndLeave, requestLeave } = useLeaveLayoutEditor({ isDirty: layout.isDirty, save: layout.save, leave: layout.stopArranging });

    // en-tête : édition (croix), disposition (rien : « Enregistrer » est en bas), sinon disposition + crayon collés
    let headerActions: PageHeaderAction[] = [];
    if (isEditing) {
        headerActions = [{ icon: "close", onPress: () => setIsEditing(false), testID: "cancelChargeEditButton" }];
    } else if (!layout.isArranging) {
        headerActions = [
            { icon: LAYOUT_ICON, iconFamily: "community", onPress: layout.startArranging, testID: "arrangeDetailButton" },
            { icon: "pencil-outline", iconFamily: "community", onPress: () => setIsEditing(true), testID: "editChargeButton" },
        ];
    }

    const back = () => {
        // en édition ou en disposition, le retour termine ce mode plutôt que de quitter le détail
        if (isEditing) setIsEditing(false);
        else if (layout.isArranging) requestLeave();
        else onBack();
    };
    // de même pour le geste d'iOS et la touche retour d'Android
    usePreventRemove(isEditing || layout.isArranging, back);

    let title = "chargeDetail";
    if (isEditing) title = "editCharge";
    else if (layout.isArranging) title = "customizeHistory";

    return (
        <SafeAreaView
            testID="chargeDetailView"
            // gauche / droite : en paysage, l'encoche ou la caméra sont sur un côté
            edges={['top', 'left', 'right']}
            style={[commonStyles.flex, { backgroundColor: colours.background }]}
        >
            <PageHeader
                title={t(title)}
                onBack={back}
                backTestID="chargeDetailBackButton"
                actions={headerActions}
            />
            {isEditing ? <ChargeEditView chargeStartDate={chargeStartDate} onDone={() => setIsEditing(false)} /> : (
                <>
                    <ScrollView
                        // « always » et non « automatic » : iOS n'ajoute la marge de la barre d'onglets que si la liste peut défiler ;
                        // le défilement coupé pendant un glissement la retirait, et tout le contenu sautait vers le bas
                        contentInsetAdjustmentBehavior="always"
                        automaticallyAdjustKeyboardInsets
                        keyboardShouldPersistTaps="handled"
                        scrollEnabled={!isDragging}
                        contentContainerStyle={styles.content}
                    >
                        <ChargeDetailGrid
                            items={layout.visible.map(id => ({ id, node: renderCard(id) }))}
                            isArranging={layout.isArranging}
                            hideLabel={t("hideDetailCard")}
                            onMove={layout.move}
                            onHide={layout.hide}
                            onDraggingChange={setIsDragging}
                        />
                        {layout.visible.length === 0 && (
                            <EmptyGrid
                                // ouvre directement la feuille « Ajouter une carte » (en passant en mode disposition)
                                onAdd={() => {
                                    layout.startArranging();
                                    openAddSheet();
                                }}
                                label={t("allDetailCardsHidden")}
                            />
                        )}
                        {layout.isArranging && (
                            <Button
                                testID="addDetailCardButton"
                                text={t("addDetailCard")}
                                icon="add"
                                iconPosition="start"
                                disabled={layout.hidden.length === 0}
                                onPress={openAddSheet}
                                buttonStyle={theme.buttons.neutral}
                            />
                        )}
                        {layout.isArranging && !layout.isDefault && (
                            <Button
                                testID="resetDetailLayoutButton"
                                text={t("resetDetailLayout")}
                                icon="restore"
                                iconPosition="start"
                                onPress={layout.reset}
                                buttonStyle={theme.buttons.neutral}
                            />
                        )}
                    </ScrollView>
                    {detail.isDirty && !layout.isArranging && (
                        <SafeAreaView edges={FOOTER_EDGES} style={styles.footer}>
                            <Button testID="saveChargeCostButton" text={t("savePrice")} onPress={detail.save} />
                        </SafeAreaView>
                    )}
                    {layout.isArranging && <SaveLayoutFooter onSave={saveAndLeave} />}
                </>
            )}
            <AddCardSheet
                visible={isAddSheetOpen}
                hidden={layout.hidden}
                labelOf={cardLabel}
                renderCard={renderCard}
                title={t("addDetailCard")}
                isLarge={id => DETAIL_CARD_SIZES[id] === 'large'}
                onShow={id => {
                    layout.show(id);
                    if (layout.hidden.length <= 1) closeAddSheet();
                }}
                onClose={closeAddSheet}
            />
        </SafeAreaView>
    );
}

/** Toutes les cartes sont masquées : invitation à en remettre. */
function EmptyGrid({ label, onAdd }: { readonly label: string; readonly onAdd: () => void }): React.JSX.Element {
    const colours = useHistoryColours();
    return (
        <TouchableOpacity testID="emptyDetailGrid" onPress={onAdd} style={[styles.empty, { borderColor: colours.border }]}>
            <DetailIcon icon="add" colour={PRIMARY_COLOUR} />
            <Text style={[subTitle2, styles.emptyText, { color: colours.secondaryText }]}>{label}</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    content: {
        padding: cardSpacing.inset,
        paddingBottom: spacerXXL,
        gap: cardSpacing.gap,
    },
    footer: {
        paddingHorizontal: cardSpacing.inset,
        paddingVertical: spacerM,
    },
    empty: {
        alignItems: 'center',
        gap: spacerM,
        padding: cardSpacing.inset,
        borderWidth: 1,
        borderStyle: 'dashed',
        ...surfaces.card,
    },
    emptyText: {
        textAlign: 'center',
    },
});

export default ChargeDetailView;
