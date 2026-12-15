import { cardSpacing, surfaces } from "../../../kelec-model/view/surfaces";
import { StyleSheet, View } from "react-native";
import { spacerM } from "../../../kelec-model/view/Spacers";
import { useHistoryColours } from "../historyColours";

type Props = {
    readonly children: React.ReactNode;
    readonly testID?: string;
    readonly style?: object;
};

/** Carte du détail d'une charge : même fond et mêmes arrondis que les cartes de l'historique. */
function DetailCard({ children, testID, style }: Props): React.JSX.Element {
    const colours = useHistoryColours();
    return (
        <View testID={testID} style={[styles.card, { backgroundColor: colours.card }, style]}>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        ...surfaces.card,
        padding: cardSpacing.inset,
        gap: spacerM,
    },
});

export default DetailCard;
