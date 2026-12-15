import { Fragment, useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import Text from "../../../screen/Common/CustomText";
import BottomSheet from "../../../screen/Common/bottomSheet/BottomSheet";
import { PRIMARY_COLOUR } from "../../kelec-model/lib/colours";
import { spacerM, spacerXL } from "../../kelec-model/view/Spacers";
import { textBody } from "../../kelec-model/view/Titles";
import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { CURRENCIES, Currency } from "../models/Tariff";
import { currencySymbol } from "../services/priceFormat";

type Props = {
    readonly selected: Currency;
    readonly onSelect: (currency: Currency) => void;
    /** Titre de la feuille, déjà traduit. */
    readonly title: string;
};

const currencyLabel = (currency: Currency) => {
    const symbol = currencySymbol(currency);
    return symbol === currency ? currency : `${currency} · ${symbol}`;
};

/**
 * Devise : une ligne avec la devise actuelle, qui ouvre la liste complète dans une feuille.
 * Reste compacte quel que soit le nombre de devises.
 */
function CurrencyPicker({ selected, onSelect, title }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <TouchableOpacity
                testID="currencyPicker"
                accessibilityRole="button"
                onPress={() => setIsOpen(true)}
                style={styles.row}
            >
                <Text style={[textBody, styles.value, { color: colours.text }]}>{currencyLabel(selected)}</Text>
                <Icon name="unfold-more" size={spacerXL} color={colours.secondaryText} />
            </TouchableOpacity>
            <BottomSheet title={title} testID="currencySheet" visible={isOpen} onClose={() => setIsOpen(false)}>
                <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
                    {CURRENCIES.map((currency, index) => {
                        const isSelected = currency === selected;
                        return (
                            <Fragment key={currency}>
                                <TouchableOpacity
                                    testID={'currencyButton' + currency}
                                    accessibilityRole="radio"
                                    accessibilityState={{ checked: isSelected }}
                                    onPress={() => {
                                        onSelect(currency);
                                        setIsOpen(false);
                                    }}
                                    style={styles.option}
                                >
                                    <Text style={[textBody, styles.value, { color: colours.text }]}>{currencyLabel(currency)}</Text>
                                    {isSelected && <Icon name="check" size={20} color={PRIMARY_COLOUR} />}
                                </TouchableOpacity>
                                {index < CURRENCIES.length - 1 && (
                                    <View style={[surfaces.divider, { backgroundColor: colours.separator }]} />
                                )}
                            </Fragment>
                        );
                    })}
                </ScrollView>
            </BottomSheet>
        </>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerM,
        minHeight: 32,
    },
    value: {
        flex: 1,
    },
    list: {
        marginTop: 10,
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacerM,
        minHeight: 48,
    },
});

export default CurrencyPicker;
