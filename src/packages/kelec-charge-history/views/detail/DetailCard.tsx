import { StyleSheet, useColorScheme, View } from "react-native";
import { WHITE_COLOUR } from "../../../kelec-model/lib/colours";
import { spacerL, spacerM } from "../../../kelec-model/view/Spacers";
import { useHistoryColours } from "../historyColours";

type Props = {
    readonly children: React.ReactNode;
    readonly testID?: string;
    readonly style?: object;
};

/** Carte du détail d'une charge : même fond et même bordure que les cartes de l'historique. */
function DetailCard({ children, testID, style }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const colours = useHistoryColours();
    return (
        <View testID={testID} style={[styles.card, { backgroundColor: WHITE_COLOUR(isDarkMode), borderColor: colours.border }, style]}>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderWidth: 1,
        borderRadius: 7,
        padding: spacerL,
        gap: spacerM,
    },
});

export default DetailCard;
