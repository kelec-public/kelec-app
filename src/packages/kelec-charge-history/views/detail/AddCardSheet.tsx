import { useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { useTheme } from '@react-navigation/native';
import Icon from "react-native-vector-icons/MaterialIcons";
import Text from "../../../../screen/Common/CustomText";
import BottomSheet from "../../../../screen/Common/bottomSheet/BottomSheet";
import { PRIMARY_COLOUR } from "../../../kelec-model/lib/colours";
import Button from "../../../kelec-model/view/Button";
import { spacerL, spacerM, spacerS } from "../../../kelec-model/view/Spacers";
import { subTitle2 } from "../../../kelec-model/view/Titles";
import { DETAIL_CARD_SIZES, DetailCardId } from "../../models/ChargeDetailLayout";
import { GRID_COLUMNS } from "../../services/detailGrid";
import { useHistoryColours } from "../historyColours";

type Props = {
    readonly visible: boolean;
    readonly hidden: readonly DetailCardId[];
    readonly labelOf: (id: DetailCardId) => string;
    /** La vraie carte, telle qu'elle s'affiche dans la grille. */
    readonly renderCard: (id: DetailCardId) => React.ReactNode;
    readonly title: string;
    readonly resetLabel: string;
    readonly onShow: (id: DetailCardId) => void;
    readonly onReset: () => void;
    readonly onClose: () => void;
};

const GAP = spacerM;
const ADD_SIZE = 24;

/**
 * Feuille « Ajouter une carte », comme la galerie des widgets iOS : un aperçu de chaque carte masquée, à la taille qu'elle
 * aura dans la grille (une colonne ou toute la largeur), avec son nom ; une touche la remet à sa place.
 * L'aperçu est la vraie carte, rendue inerte (ni touche, ni lecteur d'écran : la touche entière porte le nom).
 */
function AddCardSheet({ visible, hidden, labelOf, renderCard, title, resetLabel, onShow, onReset, onClose }: Props): React.JSX.Element {
    const theme = useTheme();
    const colours = useHistoryColours();
    const [width, setWidth] = useState(0);
    const smallWidth = width > 0 ? (width - GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS : undefined;

    return (
        <BottomSheet testID="addDetailCardSheet" visible={visible} title={title} onClose={onClose}>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
                <View style={styles.gallery} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
                    {hidden.map(id => (
                        <TouchableOpacity
                            key={id}
                            testID={'showDetailCard' + id}
                            accessibilityRole="button"
                            accessibilityLabel={labelOf(id)}
                            onPress={() => onShow(id)}
                            style={DETAIL_CARD_SIZES[id] === 'large' || smallWidth === undefined ? styles.full : { width: smallWidth }}
                        >
                            <View
                                pointerEvents="none"
                                accessibilityElementsHidden
                                importantForAccessibility="no-hide-descendants"
                            >
                                {renderCard(id)}
                            </View>
                            <View style={[styles.add, { backgroundColor: PRIMARY_COLOUR }]}>
                                <Icon name="add" size={18} color="white" />
                            </View>
                            <Text numberOfLines={1} style={[subTitle2, styles.label, { color: colours.secondaryText }]}>
                                {labelOf(id)}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>
            <View style={styles.footer}>
                <Button
                    testID="resetDetailLayoutButton"
                    buttonStyle={theme.buttons.neutral}
                    text={resetLabel}
                    icon="restore"
                    iconPosition="start"
                    onPress={onReset}
                />
            </View>
        </BottomSheet>
    );
}

const styles = StyleSheet.create({
    scroll: {
        flexShrink: 1,
    },
    scrollContent: {
        // place pour la pastille « + » qui dépasse du coin de la première carte
        paddingTop: spacerM + ADD_SIZE / 3,
        paddingHorizontal: ADD_SIZE / 3,
    },
    gallery: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        gap: GAP,
    },
    full: {
        width: '100%',
    },
    add: {
        position: 'absolute',
        top: -ADD_SIZE / 3,
        left: -ADD_SIZE / 3,
        width: ADD_SIZE,
        height: ADD_SIZE,
        borderRadius: ADD_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    label: {
        textAlign: 'center',
        marginTop: spacerS,
    },
    footer: {
        paddingTop: spacerM,
        paddingBottom: spacerL,
    },
});

export default AddCardSheet;
