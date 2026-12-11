import { StyleSheet, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import CommunityIcon from "react-native-vector-icons/MaterialCommunityIcons";

type Props = {
    readonly icon: string;
    /** Couleur de l'icône, aussi utilisée (transparente) pour le fond. */
    readonly colour: string;
    /** Icône de MaterialCommunityIcons (prises AC / DC) plutôt que MaterialIcons. */
    readonly community?: boolean;
    readonly size?: number;
};

/** Icône sur un carré arrondi teinté, comme sur les pages des tarifs. */
function DetailIcon({ icon, colour, community = false, size = 36 }: Props): React.JSX.Element {
    const IconComponent = community ? CommunityIcon : Icon;
    return (
        <View style={[styles.box, { width: size, height: size, backgroundColor: colour + '26' }]}>
            <IconComponent name={icon} size={size * 0.55} color={colour} />
        </View>
    );
}

const styles = StyleSheet.create({
    box: {
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default DetailIcon;
