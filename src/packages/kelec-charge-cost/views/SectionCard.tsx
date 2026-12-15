import { StyleSheet, View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";

type Props = {
    /** Titre de section au-dessus de la carte, déjà traduit. */
    readonly title?: string;
    /** À droite du titre (ex. nombre de tarifs). */
    readonly accessory?: React.ReactNode;
    readonly testID?: string;
    readonly children: React.ReactNode;
};

/** Titre de section des pages de tarifs, avec un élément à droite. */
export function SectionHeader({ title, accessory }: { readonly title: string; readonly accessory?: React.ReactNode }): React.JSX.Element {
    const colours = useSurfaceColours();
    return (
        <View style={styles.header}>
            <Text style={[surfaces.sectionTitle, styles.title, { color: colours.text }]}>{title}</Text>
            {accessory}
        </View>
    );
}

/** Section des pages de tarifs : un titre, puis une carte du design system. */
function SectionCard({ title, accessory, testID, children }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    return (
        <View style={styles.section}>
            {!!title && <SectionHeader title={title} accessory={accessory} />}
            <View testID={testID} style={[styles.card, { backgroundColor: colours.card }]}>
                {children}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    section: {
        gap: 10,
    },
    header: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: cardSpacing.gap,
    },
    title: {
        flexShrink: 1,
    },
    card: {
        ...surfaces.card,
        padding: cardSpacing.inset,
        gap: cardSpacing.gap,
    },
});

export default SectionCard;
