import { useContext } from "react";
import { StyleSheet, View } from "react-native";
import Icon from 'react-native-vector-icons/MaterialIcons';
import CommunityIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import { Filter, FilterName, isSwitchFilter } from "../../models/Filter";
import { useChargesFilters } from "../../controllers/ChargesFiltersContext";
import { getDateFilterValues, getNumericalFilterValues, getSwitchFilterValue } from "../../services/chargesFilters";
import FilterDateCard from "./FilterDateCard";
import FilterNumericalCard from "./FilterNumericalCard";
import FilterSwitchCard from "./FilterSwitchCard";
import BatteryPlusIcon from "../BatteryPlusIcon";
import { filterStyles, useFilterColours } from "./filterStyles";

type Props = {
    readonly filter: Filter;
}

/** Une section de la feuille des filtres : icône + titre, puis les champs selon le type de filtre. */
function FilterSection({ filter }: Props): React.JSX.Element {
    const colours = useFilterColours();
    const { languageHandler } = useContext(MainContext);
    const { filters } = useChargesFilters();

    const renderIcon = () => {
        switch (filter.filterName) {
            case FilterName.AVERAGE_POWER:
                return <Text style={[styles.diameter, { color: colours.text }]}>ø</Text>;
            case FilterName.ENERGY_RECOVERED:
                return <Icon name="battery-3-bar" size={14} color={colours.text} />;
            case FilterName.PERCENTAGE_RECOVERED:
                return <BatteryPlusIcon color={colours.text} />;
            case FilterName.DATE:
                return <Icon name="calendar-month" size={14} color={colours.text} />;
            case FilterName.ONLY_DC:
                return <CommunityIcon name="ev-plug-ccs2" size={14} color={colours.text} />;
            case FilterName.ONLY_AC:
                return <CommunityIcon name="ev-plug-type2" size={14} color={colours.text} />;
            case FilterName.ONLY_MERGED:
                return <Icon name="merge" size={14} color={colours.text} />;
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

    return (
        <View testID={"expanded" + filter.filterName} style={styles.section}>
            <View style={styles.titleRow}>
                <View style={styles.icon}>{renderIcon()}</View>
                <Text style={[filterStyles.title, styles.titleText, { color: colours.text }]}>
                    {languageHandler.getTranslation(filter.displayName)}
                </Text>
                {isSwitchFilter(filter) && (
                    <FilterSwitchCard filter={filter} filterValue={getSwitchFilterValue(filter.filterName, filters)} />
                )}
            </View>
            {renderContent()}
        </View>
    )
}

const styles = StyleSheet.create({
    section: {
        gap: 13,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    icon: {
        width: 14,
        alignItems: 'center',
    },
    diameter: {
        fontSize: 16,
        lineHeight: 18,
    },
    titleText: {
        flex: 1,
    },
});

export default FilterSection;
