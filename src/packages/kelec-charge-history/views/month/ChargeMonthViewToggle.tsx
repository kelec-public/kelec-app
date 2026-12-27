import { useContext } from "react";
import MainContext from "../../../../lib/Contexts/MainContext";
import ChargesMonthView from "../../../../lib/appPreferences/interface/chargesMonthView";
import Segments from "../../../kelec-model/view/Segments";

type Props = {
    readonly view: ChargesMonthView;
    readonly onChange: (view: ChargesMonthView) => void;
}

/** Choix « Vue calendrier » / « Vue liste » d'un mois déplié. */
function ChargeMonthViewToggle({ view, onChange }: Props): React.JSX.Element {
    const { languageHandler } = useContext(MainContext);
    return (
        <Segments
            options={[
                { value: 'calendar', label: languageHandler.getTranslation("calendarView"), testID: 'monthCalendarViewButton' },
                { value: 'list', label: languageHandler.getTranslation("listView"), testID: 'monthListViewButton' },
            ]}
            value={view}
            onChange={onChange}
        />
    );
}

export default ChargeMonthViewToggle;
