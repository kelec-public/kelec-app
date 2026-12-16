import { StyleSheet, Switch } from "react-native";
import { PRIMARY_COLOUR } from "../../../kelec-model/lib/colours";
import { Filter, getExclusiveFilter } from "../../models/Filter";
import { useChargesFilters } from "../../controllers/ChargesFiltersContext";

type Props = {
    readonly filter: Filter;
    readonly filterValue?: boolean;
}

/** Interrupteur d'un filtre oui / non (affiché à droite du titre de la section). */
function FilterSwitchCard({ filter, filterValue }: Props): React.JSX.Element {
    const { applyFilter, removeFilter } = useChargesFilters();

    const onValueChange = (value: boolean) => {
        if (value) {
            const exclusive = getExclusiveFilter(filter.filterName);
            if (exclusive) removeFilter(exclusive);
            applyFilter({
                displayName: filter.displayName,
                filterName: filter.filterName,
                filterType: { isActive: true },
            });
        } else {
            removeFilter(filter.filterName);
        }
    };

    return (
        <Switch
            testID={"filterSwitch" + filter.filterName}
            value={filterValue ?? false}
            onValueChange={onValueChange}
            trackColor={{ true: PRIMARY_COLOUR }}
            // iOS : Switch s'aligne en haut par défaut (alignSelf: 'flex-start' dans React Native)
            style={styles.switch}
        />
    )
}

const styles = StyleSheet.create({
    switch: {
        alignSelf: 'center',
    },
});

export default FilterSwitchCard;
