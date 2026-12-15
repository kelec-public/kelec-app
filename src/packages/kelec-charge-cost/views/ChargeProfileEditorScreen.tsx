import { useContext } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import { useTheme } from '@react-navigation/native';
import MainContext from "../../../lib/Contexts/MainContext";
import Text from "../../../screen/Common/CustomText";
import Button from "../../kelec-model/view/Button";
import Field from "../../kelec-model/view/Field";
import { PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { spacerM, spacerXL } from "../../kelec-model/view/Spacers";
import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { subTitle2 } from "../../kelec-model/view/Titles";
import { useChargeProfileEditor } from "../controllers/useChargeProfileEditor";
import { useVehicleName } from "../controllers/useVehicleName";
import { CHARGE_PROFILE_ICONS } from "../models/ChargeProfile";
import ChoicePills from "./ChoicePills";
import SectionCard from "./SectionCard";
import TariffPageLayout from "./TariffPageLayout";

type Props = {
    readonly vin: string;
    /** Absent : nouveau profil. */
    readonly profileId?: string;
    readonly onBack: () => void;
    /** Après l'enregistrement ou la suppression (en général : retour aux tarifs). */
    readonly onDone: () => void;
};

const ICON_SIZE = 48;

/** Page d'un profil de recharge (route `CHARGE_PROFILE_EDITOR_ROUTE`) : nom, icône, tarif connu ou prix variable. */
function ChargeProfileEditorScreen({ vin, profileId, onBack, onDone }: Props): React.JSX.Element | null {
    const theme = useTheme();
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);
    const t = (key: string) => languageHandler.getTranslation(key);
    const vehicleName = useVehicleName(vin);
    const { draft, isNew, canDelete, updateDraft, save, remove } = useChargeProfileEditor(vin, profileId, onDone);
    if (!draft) return null;

    const pricingChoices = [
        { value: false, label: t("knownTariff"), testID: "chargeProfilePricingtariff" },
        { value: true, label: t("variablePrice"), testID: "chargeProfilePricingvariable" },
    ];

    return (
        <TariffPageLayout
            testID="chargeProfileEditorView"
            title={t(isNew ? "newChargeProfile" : "editChargeProfile")}
            subtitle={vehicleName}
            onBack={onBack}
            backTestID="chargeProfileBackButton"
            action={{ icon: "check", onPress: save, testID: "saveChargeProfileButton" }}
            footer={canDelete && (
                <Button
                    testID="deleteChargeProfileButton"
                    buttonStyle={theme.buttons.neutral}
                    text={t("deleteChargeProfile")}
                    onPress={remove}
                />
            )}
        >
            <View style={styles.content}>
                <SectionCard title={t("chargeProfileName")}>
                    <Field
                        testID="chargeProfileNameInput"
                        placeholder={t("chargeProfileNamePlaceholder")}
                        value={draft.name}
                        onChangeText={name => updateDraft({ name })}
                    />
                </SectionCard>
                <SectionCard title={t("chargeProfileIcon")}>
                    <View style={styles.icons}>
                        {CHARGE_PROFILE_ICONS.map(icon => {
                            const isSelected = icon === draft.icon;
                            return (
                                <TouchableOpacity
                                    key={icon}
                                    testID={'chargeProfileIcon' + icon}
                                    onPress={() => updateDraft({ icon })}
                                    accessibilityRole="radio"
                                    accessibilityState={{ selected: isSelected }}
                                    style={[
                                        styles.icon,
                                        isSelected
                                            ? { backgroundColor: PRIMARY_COLOUR + '1F', borderColor: PRIMARY_COLOUR }
                                            : [styles.unselected, { backgroundColor: colours.surface }],
                                    ]}
                                >
                                    <Icon name={icon} size={24} color={isSelected ? PRIMARY_COLOUR : colours.text} />
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </SectionCard>
                <SectionCard title={t("chargeProfilePricing")}>
                    <ChoicePills choices={pricingChoices} selected={draft.variablePrice} onSelect={variablePrice => updateDraft({ variablePrice })} />
                    <Text testID="chargeProfilePricingDescription" style={[subTitle2, { color: colours.secondaryText }]}>
                        {t(draft.variablePrice ? "variablePriceDescription" : "knownTariffDescription")}
                    </Text>
                </SectionCard>
            </View>
        </TariffPageLayout>
    );
}

const styles = StyleSheet.create({
    unselected: {
        borderColor: 'transparent',
    },
    content: {
        gap: spacerXL,
    },
    icons: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacerM,
    },
    icon: {
        ...surfaces.inset,
        width: ICON_SIZE,
        height: ICON_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
    },
});

export default ChargeProfileEditorScreen;
