import { cardSpacing, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { Modal, ScrollView, StyleSheet, View } from "react-native";
import { useContext } from "react";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import commonStyles from '../../../lib/graphics/commonStyle';
import MainContext from '../../../lib/Contexts/MainContext';
import Text from '../../../screen/Common/CustomText';
import { useSettingsController } from "../controllers/useSettingsController";
import DebugZoneView from "./debug/DebugZoneView";
import SettingsHeader from "./SettingsHeader";
import SettingsSection from "./SettingsSection";
import { Fonts } from "../../../../theme/typography";
import AuthorCard from "./AuthorCard";
import ChoiceModal from "./ChoiceModal";

const pkg = require('../../../../package.json');

/** Onglet « Réglages ». */
function SettingsView(): React.JSX.Element {
    const controller = useSettingsController();
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);

    return (
        <>
            <Modal
                animationType="slide"
                visible={controller.isDebugZoneOpen}
                onRequestClose={() => controller.setIsDebugZoneOpen(false)}
            >
                <SafeAreaProvider>
                    <DebugZoneView setShowDebugZone={controller.setIsDebugZoneOpen} />
                </SafeAreaProvider>
            </Modal>
            <ChoiceModal
                visible={controller.isTimezoneModalOpen}
                title={languageHandler.getTranslation("timezoneOffset")}
                choices={controller.timezoneOffsetChoices}
                selected={controller.timezoneOffset}
                onSelect={controller.selectTimezoneOffset}
                onClose={controller.closeTimezoneModal}
            />
            <ChoiceModal
                visible={controller.isColorThemeModalOpen}
                title={languageHandler.getTranslation("colorTheme")}
                choices={controller.colorThemeChoices}
                selected={controller.colorTheme}
                onSelect={controller.selectColorTheme}
                onClose={controller.closeColorThemeModal}
            />
            {/* tarifs de l'électricité : choix de la voiture (plusieurs voitures) */}
            <ChoiceModal
                visible={controller.isTariffVehicleModalOpen}
                title={languageHandler.getTranslation("chooseTheCar")}
                choices={controller.tariffVehicleChoices}
                // aucune voiture présélectionnée (un VIN n'est jamais vide)
                selected=""
                onSelect={controller.openTariffs}
                onClose={controller.closeTariffVehicleModal}
            />
            <View
                testID='settingsView'
                style={[commonStyles.flex, { backgroundColor: colours.background }]}>
                {/* gauche / droite : en paysage, l'encoche ou la caméra sont sur un côté */}
                <SafeAreaView style={commonStyles.flex} edges={['top', 'left', 'right']}>
                    <SettingsHeader />
                    <ScrollView
                        style={commonStyles.flex}
                        contentContainerStyle={styles.content}
                        // iOS : le contenu défile sous la barre d'onglets flottante, sans que le bas soit caché
                        contentInsetAdjustmentBehavior="automatic"
                    >
                        <AuthorCard />
                        {controller.sections.map(section => (
                            <SettingsSection key={section.title} section={section} />
                        ))}
                        <Text testID="appVersion" style={[styles.versionText, { color: colours.secondaryText }]}>Kelec {pkg.version}</Text>
                    </ScrollView>
                </SafeAreaView>
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    content: {
        gap: 20,
        paddingTop: cardSpacing.gap,
        paddingBottom: 40,
        paddingHorizontal: cardSpacing.inset,
    },
    versionText: {
        textAlign: 'center',
        fontFamily: Fonts.light,
        fontSize: 12,
    },
});

export default SettingsView;
