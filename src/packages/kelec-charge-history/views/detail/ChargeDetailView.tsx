import { useContext, useState } from "react";
import { Platform, ScrollView, StyleSheet, useColorScheme, View } from "react-native";
import { Edge, SafeAreaView } from "react-native-safe-area-context";
import MainContext from "../../../../lib/Contexts/MainContext";
import commonStyles from "../../../../lib/graphics/commonStyle";
import { WHITE_COLOUR } from "../../../kelec-model/lib/colours";
import PageHeader from "../../../kelec-model/view/PageHeader";
import Button from "../../../kelec-model/view/Button";
import { spacerL, spacerM, spacerXXL } from "../../../kelec-model/view/Spacers";
import { useChargeDetail } from "../../controllers/useChargeDetail";
import { useChargesHistory } from "../../controllers/ChargesHistoryProvider";
import ChargeDetailHero from "./ChargeDetailHero";
import ChargeDetailStats from "./ChargeDetailStats";
import ChargePriceCard from "./ChargePriceCard";
import ChargeEditView from "./ChargeEditView";

type Props = {
    readonly chargeStartDate: string;
    readonly onBack: () => void;
    /** Ouvre les tarifs de la voiture (fournis par l'écran parent) ; absent : pas de lien vers les tarifs. */
    readonly onOpenTariffs?: () => void;
};

/**
 * Marge du bas du bouton fixé : sur iOS, la barre d'onglets flotte par-dessus l'écran et sa hauteur est dans la marge du bas ;
 * sur Android, l'écran s'arrête déjà au-dessus de la barre.
 */
const FOOTER_EDGES: Edge[] = Platform.OS === 'ios' ? ['bottom'] : [];

/**
 * Détail d'une charge (route `CHARGE_DETAIL_ROUTE`) : niveaux et horaires, chiffres de la charge, puis son prix
 * et la source de ce prix (tarif de la maison ou prix payé). Le bouton d'enregistrement n'apparaît qu'après un changement.
 * Le crayon de l'en-tête passe en mode édition (`ChargeEditView`) : correction des valeurs de la charge.
 */
function ChargeDetailView({ chargeStartDate, onBack, onOpenTariffs }: Props): React.JSX.Element | null {
    const isDarkMode = useColorScheme() === 'dark';
    const { languageHandler } = useContext(MainContext);
    const { dcThresholdKw, edits } = useChargesHistory();
    const detail = useChargeDetail(chargeStartDate);
    const [isEditing, setIsEditing] = useState(false);
    const { charge, currency } = detail;
    if (!charge || !currency) return null;

    const stopEditing = () => setIsEditing(false);

    return (
        <SafeAreaView
            testID="chargeDetailView"
            // gauche / droite : en paysage, l'encoche ou la caméra sont sur un côté
            edges={['top', 'left', 'right']}
            style={[commonStyles.flex, { backgroundColor: WHITE_COLOUR(isDarkMode) }]}
        >
            <PageHeader
                title={languageHandler.getTranslation(isEditing ? "editCharge" : "chargeDetail")}
                // en édition, le retour annule l'édition (sans enregistrer) plutôt que de quitter le détail
                onBack={isEditing ? stopEditing : onBack}
                backTestID="chargeDetailBackButton"
                action={isEditing
                    ? { icon: "close", onPress: stopEditing, testID: "cancelChargeEditButton" }
                    : { icon: "pencil-outline", iconFamily: "community", onPress: () => setIsEditing(true), testID: "editChargeButton" }}
            />
            <View style={commonStyles.navSeparator} />
            {isEditing ? <ChargeEditView chargeStartDate={chargeStartDate} onDone={stopEditing} /> : (
                <>
                    <ScrollView
                        contentInsetAdjustmentBehavior="automatic"
                        automaticallyAdjustKeyboardInsets
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={styles.content}
                    >
                        <ChargeDetailHero charge={charge} isDC={charge.isDCCharge(dcThresholdKw)} isEdited={edits.isEdited(charge)} />
                        <ChargeDetailStats charge={charge} />
                        <ChargePriceCard charge={charge} currency={currency} detail={detail} onOpenTariffs={onOpenTariffs} />
                    </ScrollView>
                    {detail.isDirty && (
                        <SafeAreaView edges={FOOTER_EDGES} style={styles.footer}>
                            <Button testID="saveChargeCostButton" text={languageHandler.getTranslation("savePrice")} onPress={detail.save} />
                        </SafeAreaView>
                    )}
                </>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    content: {
        padding: spacerL,
        paddingBottom: spacerXXL,
        gap: spacerM,
    },
    footer: {
        paddingHorizontal: spacerL,
        paddingVertical: spacerM,
    },
});

export default ChargeDetailView;
