import { StyleSheet, useColorScheme, View } from "react-native";
import commonStyles, { fontFamilyBold, fontWeightBold } from "../../../lib/graphics/commonStyle";
import { getBlackColour } from "../../../lib/graphics/utils";
import { NEUTRAL_300 } from "../lib/colours";
import Text from "../../../screen/Common/CustomText";
import GlassButton from "./GlassButton";
import GlassButtonGroup from "./GlassButtonGroup";

const ICON_SIZE = 30;
const BUTTON_PADDING = 4;

export type PageHeaderAction = {
    readonly icon: string;
    /** Famille de l'icône : MaterialIcons par défaut, ou MaterialCommunityIcons (ex. `pencil-outline`, plus fin). */
    readonly iconFamily?: 'material' | 'community';
    readonly onPress: () => void;
    readonly testID?: string;
    readonly disabled?: boolean;
};

type Props = {
    /** Titre déjà traduit. */
    readonly title: string;
    /** Ligne plus discrète sous le titre (ex. la voiture concernée). */
    readonly subtitle?: string;
    readonly subtitleTestID?: string;
    readonly onBack: () => void;
    readonly backTestID?: string;
    /** Bouton à droite (ex. options, ajouter, valider). Sans action, un espace vide garde le titre centré. */
    readonly action?: PageHeaderAction;
    /** Plusieurs boutons à droite, collés dans une même capsule (remplace `action`). */
    readonly actions?: readonly PageHeaderAction[];
};

/** En-tête d'une page poussée : retour en verre à gauche, titre centré (et son sous-titre), action en verre facultative à droite. */
const PageHeader = ({ title, subtitle, subtitleTestID, onBack, backTestID = "backButton", action, actions }: Props) => {
    const isDarkMode = useColorScheme() === 'dark';
    const group = actions && actions.length > 1 ? actions : null;
    const single = group ? undefined : actions?.[0] ?? action;
    // avec un groupe à droite, le côté gauche prend la même largeur : le titre reste centré
    const sideWidth = group ? group.length * (ICON_SIZE + 2 * BUTTON_PADDING) + 2 * BUTTON_PADDING : undefined;

    return (
        <View style={[commonStyles.rowFlex, commonStyles.spaceBetween, commonStyles.paddingHorizontal]}>
            <View style={sideWidth !== undefined && [styles.sideStart, { width: sideWidth }]}>
                <GlassButton
                    testID={backTestID}
                    icon="chevron-left"
                    iconSize={ICON_SIZE}
                    onPress={onBack}
                    glassStyle={styles.glassButton}
                />
            </View>
            {subtitle ? (
                <View style={styles.titles}>
                    <Text style={[styles.titleText, { color: getBlackColour(isDarkMode) }]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
                    <Text testID={subtitleTestID} style={styles.subtitleText} numberOfLines={1}>{subtitle}</Text>
                </View>
            ) : (
                <Text style={[styles.titleText, { color: getBlackColour(isDarkMode) }]} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
            )}
            {group && (
                <View style={[styles.sideEnd, { width: sideWidth }]}>
                    <GlassButtonGroup buttons={group} iconSize={ICON_SIZE} padding={BUTTON_PADDING} />
                </View>
            )}
            {!group && (single ? (
                <GlassButton
                    testID={single.testID}
                    icon={single.icon}
                    iconFamily={single.iconFamily}
                    iconSize={ICON_SIZE}
                    onPress={single.onPress}
                    disabled={single.disabled}
                    glassStyle={styles.glassButton}
                />
            ) : (
                <View style={styles.emptyAction} />
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    glassButton: {
        padding: BUTTON_PADDING,
        borderRadius: 999,
    },
    titleText: {
        textAlign: 'center',
        paddingHorizontal: 10,
        fontWeight: fontWeightBold,
        fontFamily: fontFamilyBold,
        fontSize: 25,
        flexShrink: 1,
        flexWrap: 'wrap',
    },
    titles: {
        alignItems: 'center',
        flexShrink: 1,
    },
    subtitleText: {
        textAlign: 'center',
        paddingHorizontal: 10,
        fontSize: 14,
        color: NEUTRAL_300,
    },
    sideStart: {
        alignItems: 'flex-start',
    },
    sideEnd: {
        alignItems: 'flex-end',
    },
    emptyAction: {
        width: ICON_SIZE + 2 * BUTTON_PADDING,
    },
});

export default PageHeader;
