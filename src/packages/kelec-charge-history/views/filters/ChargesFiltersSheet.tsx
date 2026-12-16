import { useContext } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from '@react-navigation/native';
import MainContext from "../../../../lib/Contexts/MainContext";
import BottomSheet from "../../../../screen/Common/bottomSheet/BottomSheet";
import Button from '../../../kelec-model/view/Button';
import { Filter, getFiltersAvailable } from "../../models/Filter";
import ChargesFiltersContext from "../../controllers/ChargesFiltersContext";
import { useChargesFiltersDraft } from "../../controllers/useChargesFiltersDraft";
import FilterSection from "./FilterSection";
import { cardSpacing, surfaces } from "../../../kelec-model/view/surfaces";
import { spacerL, spacerM } from "../../../kelec-model/view/Spacers";
import { FILTER_TEXT_INDENT, useFilterColours } from "./filterStyles";

type Props = {
    readonly visible: boolean;
    /** Croix ou retour : ferme sans appliquer. */
    readonly onClose: () => void;
    /** Filtres actifs, qui initialisent le brouillon à l'ouverture. */
    readonly appliedFilters: Filter[];
    /** « Appliquer » : remplace les filtres actifs par le brouillon. */
    readonly onApply: (filters: Filter[]) => void;
}

/** Feuille des filtres de l'historique : une section par filtre, « Réinitialiser » et « Appliquer ». */
function ChargesFiltersSheet({ visible, onClose, appliedFilters, onApply }: Props): React.JSX.Element {
    const { languageHandler } = useContext(MainContext);

    return (
        <BottomSheet
            title={languageHandler.getTranslation("chargesFilters")}
            testID="filtersSheet"
            visible={visible}
            onClose={onClose}
            avoidKeyboard={true}
        >
            {/* monté à chaque ouverture : le brouillon repart des filtres actifs */}
            {visible && <FiltersSheetContent appliedFilters={appliedFilters} onApply={onApply} />}
        </BottomSheet>
    )
}

function FiltersSheetContent({ appliedFilters, onApply }: Pick<Props, 'appliedFilters' | 'onApply'>): React.JSX.Element {
    const theme = useTheme();
    const colours = useFilterColours();
    const { languageHandler, appPreferences } = useContext(MainContext);
    const { draftController, resetCount, reset, apply } = useChargesFiltersDraft(appliedFilters, onApply);

    return (
        <ChargesFiltersContext.Provider value={draftController}>
            <View style={styles.content} testID="filtersView">
                <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                    {/* recréées à la réinitialisation : les champs gardent sinon leur saisie */}
                    <View key={resetCount} style={styles.sections}>
                        {getFiltersAvailable(appPreferences.mergeCharges).map((filter, index) => (
                            <View key={filter.filterName}>
                                {index > 0 && <View style={[surfaces.divider, styles.separator, { backgroundColor: colours.separator }]} />}
                                <FilterSection filter={filter} />
                            </View>
                        ))}
                    </View>
                </ScrollView>
                <View style={styles.buttons}>
                    <View style={styles.button}>
                        <Button
                            testID="resetFiltersButton"
                            onPress={reset}
                            text={languageHandler.getTranslation("resetFilters")}
                            buttonStyle={theme.buttons.neutral}
                        />
                    </View>
                    <View style={styles.button}>
                        <Button
                            testID="confirmButton"
                            onPress={apply}
                            text={languageHandler.getTranslation("applyFilters")}
                        />
                    </View>
                </View>
            </View>
        </ChargesFiltersContext.Provider>
    )
}

const styles = StyleSheet.create({
    // la feuille rétrécit (et les filtres défilent) si elle ne tient pas à l'écran
    content: {
        flexShrink: 1,
    },
    scroll: {
        flexGrow: 0,
        flexShrink: 1,
    },
    sections: {
        paddingTop: spacerL,
    },
    // séparateur aligné sur les titres (après l'icône)
    separator: {
        marginLeft: FILTER_TEXT_INDENT,
        marginVertical: cardSpacing.gap,
    },
    buttons: {
        flexDirection: 'row',
        gap: spacerM,
        marginTop: cardSpacing.inset * 2,
        marginBottom: spacerL,
    },
    button: {
        flex: 1,
    },
});

export default ChargesFiltersSheet;
