import { cardSpacing, surfaces } from "../../../kelec-model/view/surfaces";
import { LayoutAnimation, StyleSheet, View } from "react-native";
import { useCallback, useContext, useMemo, memo, useState } from "react";
import Text from "../../../../screen/Common/CustomText";
import MainContext from "../../../../lib/Contexts/MainContext";
import ChargesMonthView from "../../../../lib/appPreferences/interface/chargesMonthView";
import { fontFamilyBold, fontWeightBold } from "../../../kelec-model/lib/fonts";
import { ChargeMonth } from "../../models/ChargeMonth";
import { getChargesOfDay, getMonthDays } from "../../services/chargeMonths";
import { useChargesHistory } from "../../controllers/ChargesHistoryProvider";
import { useChargesMonthView } from "../../controllers/useChargesMonthView";
import { useChargesLayout } from "../../controllers/ChargesLayoutContext";
import { useHistoryColours } from "../historyColours";
import { useScaledStyles } from "../cardScale";
import ChargeCard from "../ChargeCard";
import ChargeMonthHeader, { MONTH_TOGGLE_DURATION } from "./ChargeMonthHeader";
import ChargeMonthViewToggle from "./ChargeMonthViewToggle";
import ChargeMonthCalendar from "./ChargeMonthCalendar";
import ChargeMonthBars from "./ChargeMonthBars";

type Props = {
    readonly month: ChargeMonth;
    /** État tenu par l'écran : le premier mois est déplié, une barre du bilan ne déplie que son mois. */
    readonly expanded: boolean;
    readonly onToggle: (monthYear: string) => void;
    /** Aperçu (page de personnalisation) : la carte sans ses charges (ni le titre de leur liste). */
    readonly withoutCharges?: boolean;
    /** Aperçu : la vue en cours de choix, pas encore enregistrée (par défaut, celle des préférences). */
    readonly previewView?: ChargesMonthView;
}

/**
 * Un mois de l'historique, dans une carte : en-tête (replie / déplie), puis vue calendrier ou barres par jour,
 * et la liste des charges. En vue calendrier, toucher un jour ne garde que ses charges ; le retoucher les remet toutes.
 * La personnalisation peut retirer la vue du mois (seulement les charges) ou le choix calendrier / liste (vue des préférences).
 */
function ChargeMonthSection({ month, expanded, onToggle, withoutCharges = false, previewView }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const { languageHandler } = useContext(MainContext);
    const { dcThresholdKw } = useChargesHistory();
    const { view: savedView, setView } = useChargesMonthView();
    const view = previewView ?? savedView;
    const { monthContent } = useChargesLayout();
    const scaledStyles = useScaledStyles(styles);

    // jour sélectionné dans le calendrier (aucun par défaut)
    const [selectedDay, setSelectedDay] = useState<number | null>(null);

    const days = useMemo(() => getMonthDays(month, new Date(), dcThresholdKw), [month, dcThresholdKw]);
    const isCalendar = monthContent.showDays && view === 'calendar';
    const charges = (isCalendar && selectedDay !== null ? getChargesOfDay(month, selectedDay) : month.charges);

    const toggleDay = useCallback((day: number) => {
        setSelectedDay(current => current === day ? null : day);
    }, []);

    const changeView = useCallback((next: ChargesMonthView) => {
        setSelectedDay(null);
        setView(next);
    }, [setView]);

    // le contenu apparaît (ou disparaît) en fondu pendant que la carte s'agrandit, et les mois suivants glissent
    const toggleExpanded = useCallback(() => {
        LayoutAnimation.configureNext(LayoutAnimation.create(
            MONTH_TOGGLE_DURATION,
            LayoutAnimation.Types.easeInEaseOut,
            LayoutAnimation.Properties.opacity,
        ));
        onToggle(month.monthYear);
    }, [onToggle, month.monthYear]);

    const separatorStyle = [styles.separator, { backgroundColor: colours.separator }];

    return (
        <View style={[styles.card, { backgroundColor: colours.card }]}>
            <ChargeMonthHeader month={month} expanded={expanded} onToggle={toggleExpanded} />
            {expanded && (
                <>
                    {monthContent.showDays && (
                        <View style={[styles.content, withoutCharges && styles.contentEnd]}>
                            {monthContent.showToggle && <ChargeMonthViewToggle view={view} onChange={changeView} />}
                            {isCalendar
                                ? <ChargeMonthCalendar month={month} days={days} selectedDay={selectedDay} onPressDay={toggleDay} />
                                : <ChargeMonthBars days={days} />}
                            {!withoutCharges && <Text testID="chargesListTitle" style={[scaledStyles.listTitle, { color: colours.text }]}>{languageHandler.getTranslation("chargesList")}</Text>}
                        </View>
                    )}
                    {!withoutCharges && charges.map((charge, index) => (
                        <View key={charge.getStartDate().toISOString()}>
                            <ChargeCard charge={charge} />
                            {index !== charges.length - 1 && <View style={[separatorStyle, styles.chargeSeparator]} />}
                        </View>
                    ))}
                </>
            )}
        </View>
    )
};

const styles = StyleSheet.create({
    card: {
        ...surfaces.listCard,
        overflow: 'hidden',
    },
    separator: {
        ...surfaces.divider,
    },
    content: {
        paddingHorizontal: cardSpacing.inset,
        gap: cardSpacing.gap,
    },
    listTitle: {
        fontSize: 14,
        fontFamily: fontFamilyBold,
        fontWeight: fontWeightBold,
        marginTop: 6,
    },
    contentEnd: {
        paddingBottom: cardSpacing.inset,
    },
    chargeSeparator: {
        marginHorizontal: cardSpacing.inset,
    },
});

export default memo(ChargeMonthSection);
