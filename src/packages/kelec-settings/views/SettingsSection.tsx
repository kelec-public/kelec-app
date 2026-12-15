import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { StyleSheet, View } from "react-native";
import Text from "../../../screen/Common/CustomText";
import { SettingSection } from "../controllers/settingsTypes";
import SettingRow from "./SettingRow";
import { settingsStyles } from "./settingsStyles";

type Props = {
    readonly section: SettingSection;
}

/** Une section : son titre (s'il y en a un) au-dessus d'une carte qui regroupe ses lignes. */
function SettingsSection({ section }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    const items = section.items.filter(item => item.visible !== false);

    return (
        <View style={styles.section}>
            {section.showTitle && (
                <Text style={[surfaces.sectionTitle, { color: colours.text }]}>{section.title}</Text>
            )}
            <View style={[surfaces.card, { backgroundColor: colours.card }]}>
                {items.map((item, index) => (
                    <View key={item.title}>
                        <SettingRow
                            testID={'testSettingRow' + item.icon}
                            title={item.title}
                            icon={item.icon}
                            type={item.type}
                            description={item.description}
                            onPress={item.onPress}
                            switchValue={item.switchValue}
                            shouldUseMaterialIcon={item.useMaterialCommunityIcon}
                        />
                        {index < items.length - 1 && <View style={[styles.separator, { backgroundColor: colours.separator }]} />}
                    </View>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    section: {
        gap: 10,
    },
    separator: {
        ...surfaces.divider,
        marginLeft: cardSpacing.inset + settingsStyles.icon.width + settingsStyles.row.gap,
        marginRight: cardSpacing.inset,
    },
});

export default SettingsSection;
