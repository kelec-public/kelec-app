import { StyleSheet, View } from "react-native";
import { useContext } from "react";
import { useTheme } from '@react-navigation/native';
import MainContext from "../../../lib/Contexts/MainContext";
import BottomSheet from "../../../screen/Common/bottomSheet/BottomSheet";
import Button from '../../kelec-model/view/Button';
import { LAYOUT_ICON } from "./layoutIcon";

type Props = {
    readonly visible: boolean;
    readonly onClose: () => void;
    readonly sortDesc: boolean;
    readonly onToggleSort: () => void;
    readonly onExport: () => void;
    /** Absent : pas de bouton d'import. */
    readonly onImport?: () => void;
    /** Absent : pas de bouton des tarifs. */
    readonly onOpenTariffs?: () => void;
    /** Absent : pas de bouton de personnalisation. */
    readonly onCustomize?: () => void;
}

/** Feuille "…" de l'historique : tri, personnalisation de l'affichage, tarifs de l'électricité, import et export. */
function ChargesOptionsSheet({ visible, onClose, sortDesc, onToggleSort, onExport, onImport, onOpenTariffs, onCustomize }: Props): React.JSX.Element {
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);

    return (
        <BottomSheet
            title={languageHandler.getTranslation("chargeHistory")}
            testID="chargesViewModal"
            onClose={onClose}
            visible={visible}
        >
            <View style={styles.modalContent}>
                <Button
                    testID={'sortButton'}
                    onPress={onToggleSort}
                    icon="sort"
                    text={sortDesc ? languageHandler.getTranslation("sortNewerToOlder")
                        : languageHandler.getTranslation("sortOlderToNewer")}
                    buttonStyle={theme.buttons.neutral}
                />
                {onCustomize && (
                    <Button
                        testID={'customizeHistoryButton'}
                        onPress={onCustomize}
                        // la même icône que la disposition du détail d'une charge (et que le bouton de l'en-tête)
                        icon={LAYOUT_ICON}
                        iconFamily="community"
                        text={languageHandler.getTranslation("customizeHistory")}
                        buttonStyle={theme.buttons.neutral}
                    />
                )}
                {onOpenTariffs && (
                    <Button
                        testID={'tariffButton'}
                        onPress={onOpenTariffs}
                        icon={"electrical-services"}
                        text={languageHandler.getTranslation("electricityTariff")}
                        buttonStyle={theme.buttons.neutral}
                    />
                )}
                {onImport && (
                    <Button
                        testID={'importButton'}
                        onPress={onImport}
                        icon={"system-update-alt"}
                        text={languageHandler.getTranslation("import")}
                        buttonStyle={theme.buttons.neutral}
                    />
                )}
                <Button
                    testID={'exportButton'}
                    onPress={onExport}
                    icon={"ios-share"}
                    text={languageHandler.getTranslation("export")}
                    buttonStyle={theme.buttons.neutral}
                />
            </View>
        </BottomSheet>
    )
}

const styles = StyleSheet.create({
    modalContent: {
        marginTop: 10,
        gap: 10
    },
});

export default ChargesOptionsSheet;
