import { useContext } from "react";
import { ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import MainContext from "../../../lib/Contexts/MainContext";
import Text from "../../../screen/Common/CustomText";
import { PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { spacerM, spacerS } from "../../kelec-model/view/Spacers";
import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { textBody } from "../../kelec-model/view/Titles";
import { ChargeProfile, profileName } from "../models/ChargeProfile";

type Props = {
    readonly profiles: ChargeProfile[];
    readonly selectedId: string | undefined;
    readonly onSelect: (profileId: string) => void;
    /** Ajoute un profil (dernière pastille) ; absent : pas de pastille d'ajout. */
    readonly onAdd?: () => void;
};

/**
 * Profils de recharge sur une ligne qui défile : une pastille par profil (icône et nom), la choisie mise en avant,
 * et une pastille « Nouveau profil ». Utilisée par la page des tarifs et par le détail d'une charge.
 */
function ChargeProfileChips({ profiles, selectedId, onSelect, onAdd }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);

    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} keyboardShouldPersistTaps="handled">
            {profiles.map(profile => {
                const isSelected = profile.id === selectedId;
                const colour = isSelected ? PRIMARY_COLOUR : colours.text;
                return (
                    <TouchableOpacity
                        key={profile.id}
                        testID={'chargeProfile' + profile.id}
                        onPress={() => onSelect(profile.id)}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: isSelected }}
                        style={[
                            styles.chip,
                            isSelected
                                ? { backgroundColor: PRIMARY_COLOUR + '1F', borderColor: PRIMARY_COLOUR }
                                : [styles.unselected, { backgroundColor: colours.surface }],
                        ]}
                    >
                        <Icon name={profile.icon} size={18} color={colour} />
                        <Text numberOfLines={1} style={[textBody, { color: colour }]}>{profileName(profile, t)}</Text>
                    </TouchableOpacity>
                );
            })}
            {onAdd && (
                <TouchableOpacity
                    testID="addChargeProfileButton"
                    onPress={onAdd}
                    accessibilityRole="button"
                    style={[styles.chip, styles.add, { borderColor: colours.border }]}
                >
                    <Icon name="add" size={18} color={colours.secondaryText} />
                    <Text numberOfLines={1} style={[textBody, { color: colours.secondaryText }]}>{t("newChargeProfile")}</Text>
                </TouchableOpacity>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    unselected: {
        borderColor: 'transparent',
    },
    row: {
        gap: spacerS * 2,
    },
    chip: {
        ...surfaces.pill,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerS,
        minHeight: 36,
        paddingHorizontal: spacerM,
        borderWidth: 1,
    },
    add: {
        borderStyle: 'dashed',
    },
});

export default ChargeProfileChips;
