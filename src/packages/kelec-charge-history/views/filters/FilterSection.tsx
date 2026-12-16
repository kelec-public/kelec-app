import { useContext } from "react";
import { StyleSheet, View } from "react-native";
import Icon from 'react-native-vector-icons/MaterialIcons';
import CommunityIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import { textBody } from "../../../kelec-model/view/Titles";
import { spacerM } from "../../../kelec-model/view/Spacers";
import { Filter, FilterName, isSwitchFilter } from "../../models/Filter";
import { useChargesFilters } from "../../controllers/ChargesFiltersContext";
import { getDateFilterValues, getNumericalFilterValues, getSwitchFilterValue } from "../../services/chargesFilters";
import FilterDateCard from "./FilterDateCard";
import FilterNumericalCard from "./FilterNumericalCard";
import FilterSwitchCard from "./FilterSwitchCard";
import BatteryPlusIcon from "../BatteryPlusIcon";
import { FILTER_ICON_SIZE, FILTER_TEXT_INDENT, FILTER_TITLE_GAP, useFilterColours } from "./filterStyles";

type Props = {
    readonly filter: Filter;
}

/** Une section de la feuille des filtres : icône + titre (et interrupteur), puis les champs selon le type de filtre. */
function FilterSection({ filter }: Props): React.JSX.Element {
    const colours = useFilterColours();
    const { languageHandler } = useContext(MainContext);
    const { filters } = useChargesFilters();
    const iconColour = colours.secondaryText;

    const renderIcon = () => {
        switch (filter.filterName) {
            case FilterName.AVERAGE_POWER:
                return <Text style={[styles.diameter, { color: iconColour }]}>ø</Text>;
            case FilterName.ENERGY_RECOVERED:
                return <Icon name="battery-3-bar" size={FILTER_ICON_SIZE} color={iconColour} />;
            case FilterName.PERCENTAGE_RECOVERED:
                return <BatteryPlusIcon color={iconColour} size={FILTER_ICON_SIZE - 4} />;
            case FilterName.DATE:
                return <Icon name="calendar-month" size={FILTER_ICON_SIZE} color={iconColour} />;
            case FilterName.ONLY_DC:
                return <CommunityIcon name="ev-plug-ccs2" size={FILTER_ICON_SIZE} color={iconColour} />;
            case FilterName.ONLY_AC:
                return <CommunityIcon name="ev-plug-type2" size={FILTER_ICON_SIZE} color={iconColour} />;
            case FilterName.ONLY_MERGED:
                return <Icon name="merge" size={FILTER_ICON_SIZE} color={iconColour} />;
        }
    };

    const renderContent = () => {
        switch (filter.filterName) {
            case FilterName.DATE: {
                const { filterValueMin, filterValueMax } = getDateFilterValues(filter.filterName, filters);
                return <FilterDateCard filter={filter} filterValueMin={filterValueMin} filterValueMax={filterValueMax} />
            }
            case FilterName.ONLY_DC:
            case FilterName.ONLY_AC:
            case FilterName.ONLY_MERGED:
                // l'interrupteur est à droite du titre
                return null;
            default: {
                const { filterValueMin, filterValueMax } = getNumericalFilterValues(filter.filterName, filters);
                return <FilterNumericalCard filter={filter} filterValueMin={filterValueMin} filterValueMax={filterValueMax} />
            }
        }
    };

    const content = renderContent();

    return (
        <View testID={"expanded" + filter.filterName} style={styles.section}>
            <View style={styles.titleRow}>
                <View style={styles.icon}>{renderIcon()}</View>
                <Text style={[textBody, styles.titleText, { color: colours.text }]}>
                    {languageHandler.getTranslation(filter.displayName)}
                </Text>
                {isSwitchFilter(filter) && (
                    <FilterSwitchCard filter={filter} filterValue={getSwitchFilterValue(filter.filterName, filters)} />
                )}
            </View>
            {content && <View style={styles.content}>{content}</View>}
        </View>
    )
}

const styles = StyleSheet.create({
    section: {
        gap: spacerM,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: FILTER_TITLE_GAP,
        // même hauteur avec ou sans interrupteur
        minHeight: 32,
    },
    icon: {
        width: FILTER_ICON_SIZE,
        alignItems: 'center',
    },
    diameter: {
        fontSize: 20,
        lineHeight: 22,
    },
    titleText: {
        flex: 1,
        flexWrap: 'wrap',
    },
    // champs alignés sur le titre
    content: {
        marginLeft: FILTER_TEXT_INDENT,
    },
});

export default FilterSection;
