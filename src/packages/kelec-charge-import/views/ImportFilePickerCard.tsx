import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import Text from "../../../screen/Common/CustomText";
import { PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { spacerS, spacerXL } from "../../kelec-model/view/Spacers";
import { subTitle2 } from "../../kelec-model/view/Titles";
import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";

type Props = {
    /** Textes déjà traduits. */
    readonly title: string;
    readonly subtitle: string;
    /** Nom du fichier déjà choisi, s'il y en a un. */
    readonly fileName: string | null;
    readonly isLoading: boolean;
    readonly onPress: () => void;
};

/** Zone pour choisir le fichier à importer. */
function ImportFilePickerCard({ title, subtitle, fileName, isLoading, onPress }: Props): React.JSX.Element {
    const colours = useSurfaceColours();

    return (
        <TouchableOpacity
            testID="filePickerCard"
            onPress={onPress}
            disabled={isLoading}
            accessibilityRole="button"
            style={[styles.card, { backgroundColor: colours.card, borderColor: colours.border }]}
        >
            <View style={[styles.iconCircle, { backgroundColor: colours.surface }]}>
                {isLoading
                    ? <ActivityIndicator color={PRIMARY_COLOUR} />
                    : <Icon name={fileName ? "description" : "upload-file"} size={26} color={PRIMARY_COLOUR} />}
            </View>
            <Text style={[surfaces.sectionTitle, styles.centered, { color: colours.text }]}>{title}</Text>
            <Text style={[subTitle2, styles.centered, { color: fileName ? colours.text : colours.secondaryText }]} testID="filePickerCardSubtitle">
                {fileName ?? subtitle}
            </Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        alignItems: 'center',
        gap: spacerS,
        padding: spacerXL,
        ...surfaces.card,
        // zone de dépôt : le contour pointillé invite à choisir un fichier
        borderWidth: 1.5,
        borderStyle: 'dashed',
    },
    iconCircle: {
        width: 64,
        height: 64,
        ...surfaces.pill,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacerS,
    },
    centered: {
        textAlign: 'center',
    },
});

export default ImportFilePickerCard;
