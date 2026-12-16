import { useContext } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import { subTitle2, textBody } from "../../../kelec-model/view/Titles";
import { Filter, FilterNumerical } from "../../models/Filter";
import { useNumericalFilterController } from "../../controllers/useNumericalFilterController";
import { filterStyles, useFilterColours } from "./filterStyles";

type Props = {
    readonly filter: Filter;
    readonly filterValueMin?: number; // si le filtre est déjà appliqué
    readonly filterValueMax?: number; // si le filtre est déjà appliqué
}

/** Champs « Supérieure à » / « Inférieure à » d'un filtre numérique, l'unité dans le champ. */
function FilterNumericalCard({ filter, filterValueMin, filterValueMax }: Props): React.JSX.Element {
    const colours = useFilterColours();
    const { languageHandler } = useContext(MainContext);
    const { min, max, unit } = filter.filterType as FilterNumerical;
    const { minValue, maxValue, onMinChange, onMaxChange } = useNumericalFilterController(filter, filterValueMin, filterValueMax);

    const renderInput = (side: 'left' | 'right', label: string, value: string, onChangeText: (text: string) => void, placeholder: number) => (
        <View style={filterStyles.column}>
            <Text style={[subTitle2, { color: colours.secondaryText }]}>{label}</Text>
            <View style={[filterStyles.inputBox, { backgroundColor: colours.surface }]}>
                <TextInput
                    style={[textBody, styles.input, { color: colours.text }]}
                    keyboardType="numeric"
                    value={value}
                    testID={side + "TextInput" + filter.filterName}
                    onChangeText={onChangeText}
                    placeholder={placeholder + ''}
                    placeholderTextColor={colours.placeholder}
                    accessibilityLabel={label}
                />
                <Text style={[subTitle2, { color: colours.secondaryText }]}>{unit}</Text>
            </View>
        </View>
    );

    return (
        <View style={filterStyles.columns}>
            {renderInput('left', languageHandler.getTranslation("filterGreaterThan"), minValue, onMinChange, min)}
            {renderInput('right', languageHandler.getTranslation("filterLowerThan"), maxValue, onMaxChange, max)}
        </View>
    )
}

const styles = StyleSheet.create({
    input: {
        flex: 1,
        // la hauteur suit la taille de la police
        minHeight: 44,
        paddingVertical: 0,
        paddingHorizontal: 0,
    },
});

export default FilterNumericalCard;
