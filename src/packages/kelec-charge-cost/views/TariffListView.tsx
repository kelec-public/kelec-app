import { useContext } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import MainContext from "../../../lib/Contexts/MainContext";
import Text from "../../../screen/Common/CustomText";
import Button from "../../kelec-model/view/Button";
import TariffPageLayout from "./TariffPageLayout";
import { ORANGE_ONE, PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { spacerM, spacerXL } from "../../kelec-model/view/Spacers";
import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { subTitle2, subTitle3, textBody } from "../../kelec-model/view/Titles";
import { ChargeProfile, defaultProfile, profileName } from "../models/ChargeProfile";
import { Currency, TariffSettings, toLocalDate } from "../models/Tariff";
import { tariffStatus } from "../services/tariffList";
import CurrencyPicker from "./CurrencyPicker";
import Badge from "./Badge";
import TariffCard from "./TariffCard";
import PriceRow from "./PriceRow";
import SectionCard, { SectionHeader } from "./SectionCard";
import ChargeProfileChips from "./ChargeProfileChips";
import IconBox from "./IconBox";

type Props = {
    /** Voiture dont ce sont les tarifs (déjà mise en forme). */
    readonly vehicleName?: string;
    readonly settings: TariffSettings;
    /** Profil de recharge affiché (ses tarifs). */
    readonly profile: ChargeProfile;
    readonly onSelectProfile: (profileId: string) => void;
    /** `profileId` absent : nouveau profil. */
    readonly onOpenProfile: (profileId?: string) => void;
    readonly onBack: () => void;
    readonly onSelectCurrency: (currency: Currency) => void;
    /** Pertes à la recharge saisies (%), telles quelles. */
    readonly chargingLoss: string;
    readonly isChargingLossValid: boolean;
    readonly onChangeChargingLoss: (text: string) => void;
    readonly onEditTariff: (id: string) => void;
    readonly onAddTariff: () => void;
};

/**
 * Devise, pertes à la recharge, puis les profils de recharge : le profil affiché (nom, icône, type de prix)
 * et ses tarifs, une carte par tarif, le plus récent en haut.
 */
function TariffListView({
    vehicleName, settings, profile, onSelectProfile, onOpenProfile,
    onBack, onSelectCurrency, chargingLoss, isChargingLossValid, onChangeChargingLoss, onEditTariff, onAddTariff,
}: Props): React.JSX.Element {
    const { languageHandler } = useContext(MainContext);
    const colours = useSurfaceColours();
    const t = (key: string) => languageHandler.getTranslation(key);
    const today = toLocalDate(new Date());
    const tariffs = profile.tariffs;
    const isDefault = defaultProfile(settings.profiles)?.id === profile.id;

    // prix variable : une explication ; sans tarif : un bouton explicite ; sinon l'historique des tarifs
    let tariffsSection: React.ReactNode;
    if (profile.variablePrice) {
        tariffsSection = (
            <Text testID="variablePriceDescription" style={[subTitle2, { color: colours.secondaryText }]}>
                {t("variablePriceDescription")}
            </Text>
        );
    } else if (tariffs.length === 0) {
        tariffsSection = (
            <View style={styles.section}>
                <Text testID="noTariff" style={[textBody, { color: colours.secondaryText }]}>{t("noTariff")}</Text>
                {/* premier tarif : un bouton explicite, le « + » de l'en-tête prend ensuite le relais */}
                <Button testID="addFirstTariffButton" text={t("addTariff")} onPress={onAddTariff} />
            </View>
        );
    } else {
        tariffsSection = (
            <View style={styles.section}>
                <SectionHeader
                    title={t("tariffHistory")}
                    accessory={<Badge text={t("tariffPeriodsCount").replace('{count}', String(tariffs.length))} />}
                />
                {/* le plus récent en haut ; l'index (testID) reste celui de l'ordre chronologique */}
                {tariffs.map((tariff, index) => ({ tariff, index })).reverse().map(({ tariff, index }) => (
                    <TariffCard
                        key={tariff.id}
                        testID={'tariffRow' + index}
                        tariff={tariff}
                        tariffs={tariffs}
                        currency={settings.currency}
                        status={tariffStatus(tariffs, tariff.id, today)}
                        onPress={() => onEditTariff(tariff.id)}
                    />
                ))}
            </View>
        );
    }

    return (
        <TariffPageLayout
            testID="tariffListView"
            title={t("electricityTariff")}
            subtitle={vehicleName}
            onBack={onBack}
            backTestID="tariffListBackButton"
            // prix variable : pas de tarif à ajouter
            action={{ icon: "add", onPress: onAddTariff, testID: "addTariffButton", disabled: !!profile.variablePrice }}
        >
            <View style={styles.content}>
                <SectionCard title={t("currency")}>
                    <CurrencyPicker title={t("currency")} selected={settings.currency} onSelect={onSelectCurrency} />
                </SectionCard>
                <SectionCard title={t("chargingLoss")}>
                    <PriceRow
                        testID="chargingLossInput"
                        icon="trending-down"
                        iconColour={ORANGE_ONE}
                        label={t("chargingLossLabel")}
                        value={chargingLoss}
                        onChangeText={onChangeChargingLoss}
                        unit="%"
                        placeholder="0"
                    />
                    <Text testID="chargingLossHint" style={[subTitle2, { color: colours.secondaryText }]}>
                        {t(isChargingLossValid ? "chargingLossDescription" : "invalidChargingLoss")}
                    </Text>
                </SectionCard>
                <View style={styles.section}>
                    <SectionHeader title={t("chargeProfiles")} />
                    <ChargeProfileChips
                        profiles={settings.profiles}
                        selectedId={profile.id}
                        onSelect={onSelectProfile}
                        onAdd={() => onOpenProfile()}
                    />
                    <TouchableOpacity
                        testID="editChargeProfileButton"
                        onPress={() => onOpenProfile(profile.id)}
                        style={[styles.profile, { backgroundColor: colours.card }]}
                    >
                        <IconBox icon={profile.icon} colour={PRIMARY_COLOUR} />
                        <View style={styles.profileTexts}>
                            <Text testID="chargeProfileName" style={[textBody, { color: colours.text }]}>{profileName(profile, t)}</Text>
                            <Text style={[subTitle3, { color: colours.secondaryText }]}>
                                {[t(profile.variablePrice ? "variablePrice" : "knownTariff"), isDefault ? t("defaultChargeProfile") : null]
                                    .filter(Boolean).join(' · ')}
                            </Text>
                        </View>
                        <Icon name="edit" size={18} color={colours.secondaryText} />
                    </TouchableOpacity>
                </View>
                {tariffsSection}
            </View>
        </TariffPageLayout>
    );
}

const styles = StyleSheet.create({
    content: {
        gap: spacerXL,
    },
    section: {
        gap: cardSpacing.gap,
    },
    profile: {
        ...surfaces.card,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerM,
        padding: cardSpacing.inset,
    },
    profileTexts: {
        flex: 1,
        gap: 2,
    },
});

export default TariffListView;
