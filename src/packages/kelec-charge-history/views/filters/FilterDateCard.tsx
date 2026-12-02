import { useContext, useEffect, useState } from "react";
import { View } from "react-native";
import MainContext from "../../../../lib/Contexts/MainContext";
import { Filter } from "../../models/Filter";
import { useChargesFilters } from "../../controllers/ChargesFiltersContext";
import FilterDateField from "./FilterDateField";
import { filterStyles } from "./filterStyles";

type Props = {
    readonly filter: Filter;
    readonly filterValueMin?: Date;
    readonly filterValueMax?: Date;
}

/** Dates de début et de fin du filtre date. */
function FilterDateCard({ filter, filterValueMin, filterValueMax }: Props): React.JSX.Element {
    const { applyFilter, removeFilter } = useChargesFilters();
    const { languageHandler } = useContext(MainContext);

    // initialisées avec le filtre déjà appliqué, s'il existe
    const [startDate, setStartDate] = useState<Date | undefined>(filterValueMin);
    const [endDate, setEndDate] = useState<Date | undefined>(filterValueMax);

    useEffect(() => {
        if (!startDate && !endDate) {
            removeFilter(filter.filterName);
            return;
        }
        applyFilter({
            displayName: filter.displayName,
            filterName: filter.filterName,
            filterType: { startDate, endDate },
        });
    }, [startDate, endDate]);

    return (
        <View style={filterStyles.columns}>
            <FilterDateField
                label={languageHandler.getTranslation("start_date")}
                value={startDate}
                onChange={setStartDate}
                testIDSuffix="start_date"
            />
            <FilterDateField
                label={languageHandler.getTranslation("end_date")}
                value={endDate}
                onChange={setEndDate}
                testIDSuffix="end_date"
            />
        </View>
    )
}

export default FilterDateCard;
