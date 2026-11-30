import { StyleSheet, View, useColorScheme } from "react-native";
import { useTheme } from "@react-navigation/native";
import Text from "../../../screen/Common/CustomText";
import { SettingSection } from "../controllers/settingsTypes";
import SettingRow from "./SettingRow";
import { borderColour, separatorColour, settingsStyles } from "./settingsStyles";

type Props = {
    readonly section: SettingSection;
}

/** Une section : son titre (s'il y en a un) au-dessus d'une carte qui regroupe ses lignes. */
function SettingsSection({ section }: Props): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const theme = useTheme();
    const items = section.items.filter(item => item.visible !== false);

    return (
        <View style={styles.section}>
            {section.showTitle && (
                <Text style={[settingsStyles.sectionTitle, { color: theme.colors.text }]}>{section.title}</Text>
            )}
            <View style={[settingsStyles.card, { backgroundColor: theme.colors.primaryContainer, borderColor: borderColour(isDarkMode) }]}>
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
                        {index < items.length - 1 && <View style={[styles.separator, { backgroundColor: separatorColour(isDarkMode) }]} />}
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
        height: 1,
        marginHorizontal: 16,
    },
});

export default SettingsSection;
