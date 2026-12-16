import { StyleSheet, View } from "react-native";
import Icon from 'react-native-vector-icons/MaterialIcons';
import Text from "../../../../screen/Common/CustomText";
import { useHistoryColours } from "../historyColours";
import { useCardScale, useScaledStyles } from "../cardScale";

type Props = {
    /** Nom d'une icône MaterialIcons, ou l'icône elle-même (ex. une autre famille). */
    readonly icon: string | React.ReactNode;
    /** Couleur de l'icône (par défaut : couleur des textes). */
    readonly iconColour?: string;
    readonly label: string;
    /** Ligne plus discrète sous le libellé (ex. prix extrêmes, charges sans prix). */
    readonly detail?: string;
    /** Valeur, alignée à droite : nombres en `valueStyle`, unités en `unitStyle` (voir `useSummaryTotalStyles`). */
    readonly children: React.ReactNode;
}

/** Diamètre de la pastille de l'icône (à la taille des textes des cartes) ; avec l'écart, le retrait des traits sous la ligne. */
export const ICON_BOX_SIZE = 30;
export const ROW_GAP = 12;

/** Ligne d'un total du bilan annuel : icône dans une pastille, libellé à gauche, valeur à droite. */
function SummaryTotalRow({ icon, iconColour, label, detail, children }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    const { size: scaled } = useCardScale();
    const scaledStyles = useScaledStyles(styles);
    const box = scaled(ICON_BOX_SIZE);

    return (
        <View style={styles.row}>
            <View style={[styles.iconBox, { width: box, height: box, borderRadius: box / 2, backgroundColor: colours.surface }]}>
                {typeof icon === 'string' ? <Icon name={icon} size={scaled(16)} color={iconColour ?? colours.text} /> : icon}
            </View>
            {detail ? (
                <View style={styles.labels}>
                    <Text style={[scaledStyles.label, { color: colours.secondaryText }]} numberOfLines={1}>{label}</Text>
                    <Text style={[scaledStyles.detail, { color: colours.secondaryText }]} numberOfLines={1}>{detail}</Text>
                </View>
            ) : (
                <Text style={[scaledStyles.label, styles.labels, { color: colours.secondaryText }]} numberOfLines={1}>{label}</Text>
            )}
            {children}
        </View>
    );
}

/** Styles de la valeur d'un total : nombre et unité (plus petite, grisée). */
export const useSummaryTotalStyles = (valueColour: string) => {
    const colours = useHistoryColours();
    return {
        valueStyle: [styles.value, { color: valueColour }],
        unitStyle: [styles.unit, { color: colours.secondaryText }],
    };
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: ROW_GAP,
        paddingVertical: 9,
    },
    iconBox: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    labels: {
        flex: 1,
    },
    label: {
        fontSize: 13,
    },
    detail: {
        fontSize: 11,
        marginTop: 1,
    },
    value: {
        fontSize: 16,
    },
    unit: {
        fontSize: 11,
    },
});

export default SummaryTotalRow;
