import { StyleSheet, Switch, TouchableOpacity, View, useColorScheme } from "react-native";
import Text from "../../../screen/Common/CustomText";
import Icon from "react-native-vector-icons/MaterialIcons";
import MaterialIcon from "react-native-vector-icons/MaterialCommunityIcons";
import { getBlackColour } from "../../../lib/graphics/utils";
import { PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { OptionType } from "../controllers/settingsTypes";
import { settingsStyles } from "./settingsStyles";

type SettingRowProps = {
    readonly testID?: string;
    readonly icon: string;
    readonly title: string;
    readonly description?: string;
    readonly onPress?: () => void;
    readonly type: OptionType;
    readonly switchValue?: boolean;
    readonly shouldUseMaterialIcon?: boolean;
}

/** Une ligne : icône, titre et description à gauche, chevron (navigation) ou interrupteur à droite. */
function SettingRow({ testID, icon, title, description, onPress, type, switchValue, shouldUseMaterialIcon }: SettingRowProps): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const colour = getBlackColour(isDarkMode);
    const IconComponent = shouldUseMaterialIcon ? MaterialIcon : Icon;

    return (
        <TouchableOpacity testID={testID} onPress={onPress} style={styles.row}>
            <IconComponent name={icon} color={colour} size={24} />
            {/* largeur donnée par la ligne (jusqu'au chevron / interrupteur) : les textes sont mesurés et dessinés à la même largeur */}
            <View style={styles.texts}>
                <Text style={[settingsStyles.title, { color: colour }]}>{title}</Text>
                {description ? <Text style={[settingsStyles.description, { color: colour }]}>{description}</Text> : null}
            </View>
            {type === OptionType.NAVIGATE
                ? <Icon name="arrow-forward-ios" size={16} color={colour} />
                : <Switch value={switchValue} onValueChange={onPress} trackColor={{ true: PRIMARY_COLOUR }} />}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
        paddingVertical: 14,
        paddingHorizontal: 20,
    },
    texts: {
        flex: 1,
        gap: 4,
    },
});

export default SettingRow;
