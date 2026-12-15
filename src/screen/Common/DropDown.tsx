import React, { ComponentRef, useRef, useState, useEffect } from "react";
import { Image, Dimensions, ScrollView, StyleSheet, TouchableWithoutFeedback, View, Modal, TouchableOpacity, Animated } from "react-native";
import Text from "./CustomText";
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { getCarMakerLogo } from "../../lib/graphics/utils";
import { CarMaker } from "../../lib/clients/accounts/account";
import { BatteryApi, BrandApi, ModelApi } from "../../lib/clients/kelec-api/kelecApiHandler";
import KelecCard from "../../packages/kelec-model/view/Card";
import { surfaces, useSurfaceColours } from "../../packages/kelec-model/view/surfaces";
import { spacerS, spacerXL, spacerXXL } from "../../packages/kelec-model/view/Spacers";
import { CommonStyles } from "../../packages/kelec-model/view/Styles";
import { textBody } from "../../packages/kelec-model/view/Titles";

interface DropDownData {
    testID: string;
    label: string;
    value: string | number;
    additionalProp?: string; // to store for example the engine 
    apiData: BrandApi | ModelApi | BatteryApi;
};

enum DropDownType {
    BRAND = 'brand',
    MODEL = 'model',
    BATTERY = 'battery',
};

type CustomDropDownProps = {
    backgroundColor?: string;
    testID: string;
    placeholder: string;
    onChange: (item: DropDownData) => void;
    data: DropDownData[];
    value: DropDownData | null;
    dropDownType: DropDownType;
}

const CustomDropDown = ({ backgroundColor, testID, placeholder, onChange, data, value, dropDownType }: CustomDropDownProps): React.JSX.Element => {
    const [isFocus, setIsFocus] = useState(false);
    const dropdownRef = useRef<ComponentRef<typeof View>>(null);
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;

    const colours = useSurfaceColours();
    const { isDarkMode } = colours;

    const [selectedItem, setSelectedItem] = useState<DropDownData | null>(null);

    useEffect(() => {
        if (isFocus) {
            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
                Animated.timing(scaleAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                })
            ]).start();
        } else {
            fadeAnim.setValue(0);
            scaleAnim.setValue(0.95);
        }
    }, [isFocus, fadeAnim, scaleAnim]);

    const generateChoiceList = (): React.JSX.Element => {
        const choices = data.map((item: DropDownData, index) => {
            return (
                <TouchableOpacity
                    testID={item.testID}
                    onPress={() => {
                        onChange(item);
                        setSelectedItem(item);
                        setIsFocus(false);
                    }}
                    key={item.value}
                    style={[styles.choiceItem, index < data.length - 1 && [styles.divider, { borderBottomColor: colours.separator }]]}
                >
                    {dropDownType === DropDownType.BRAND && (
                        <Image style={styles.logo} source={getCarMakerLogo(item.value as CarMaker, isDarkMode)} />
                    )}
                    {dropDownType === DropDownType.MODEL && item.additionalProp === 'ELEC' && (
                        <Icon name="ev-plug-ccs2" size={spacerXL} color={colours.text} />
                    )}
                    {dropDownType === DropDownType.MODEL && item.additionalProp === 'PHEV' && (
                        <View style={styles.iconContainer}>
                            <Icon name="ev-plug-type2" size={20} color={colours.text} />
                            <Icon name="gas-station" size={20} color={colours.text} />
                        </View>
                    )}
                    <Text style={styles.choiceText}>{item.label}</Text>
                </TouchableOpacity>
            )
        });
        return (
            <View style={[styles.choiceWrapper, { backgroundColor: backgroundColor ?? colours.card }]}>
                <ScrollView>
                    {choices}
                </ScrollView>
            </View>
        )
    }

    return (
        <>
            <KelecCard
                variant="surface"
                isSelected={isFocus}
            >
                <View
                    style={[CommonStyles.container, isFocus && styles.focused]}
                    ref={dropdownRef}
                >
                    <TouchableWithoutFeedback
                        onPress={() => {
                            setIsFocus(!isFocus);
                        }}
                        testID={testID}
                    >
                        <View style={styles.row}>
                            <View style={styles.value}>
                                {value && dropDownType === DropDownType.BRAND && (
                                    <Image style={styles.selectedLogo} source={getCarMakerLogo(value.value as CarMaker, isDarkMode)} />
                                )}
                                {dropDownType === DropDownType.MODEL && selectedItem?.additionalProp === 'ELEC' && value && (
                                    <View style={styles.iconSmallContainer}>
                                        <Icon name="ev-plug-ccs2" size={spacerXL} color={colours.text} />
                                    </View>
                                )}
                                {dropDownType === DropDownType.MODEL && selectedItem?.additionalProp === 'PHEV' && value && (
                                    <View style={styles.iconSmallContainer}>
                                        <Icon name="ev-plug-type2" size={spacerXL} color={colours.text} />
                                        <Icon name="gas-station" size={spacerXL} color={colours.text} />
                                    </View>
                                )}
                                <Text
                                    style={[textBody, styles.label, { color: value ? colours.text : colours.secondaryText }]}
                                    testID={testID + '-label'}
                                >
                                    {value ? value.label : placeholder}
                                </Text>
                            </View>
                            <Icon
                                name={isFocus ? "chevron-up" : "chevron-down"}
                                size={spacerXL}
                                color={colours.text}
                            />
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </KelecCard>

            <Modal
                visible={isFocus}
                transparent={true}
                animationType="fade"
                onRequestClose={() => {
                    setIsFocus(false);
                }}
            >
                <TouchableWithoutFeedback
                    onPress={() => {
                        setIsFocus(false);
                    }}
                >
                    <View style={styles.modalOverlay}>
                        <Animated.View
                            style={[
                                styles.modalContent,
                                {
                                    backgroundColor: backgroundColor ?? colours.card,
                                    opacity: fadeAnim,
                                    transform: [{ scale: scaleAnim }]
                                }
                            ]}
                        >
                            {generateChoiceList()}
                        </Animated.View>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>
        </>
    )
};

const styles = StyleSheet.create({

    focused: { zIndex: 1001 },
    row: { flexDirection: 'row', alignItems: 'center' },
    value: { flexDirection: 'row', flex: 1, alignItems: 'center' },
    label: { flexShrink: 1 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth },
    selectedLogo: {
        width: 20,
        height: 20,
        resizeMode: 'contain',
        marginRight: 10,
    },
    iconContainer: {
        display: 'flex',
        flexDirection: 'row',
        gap: 0,
        width: spacerXXL,
        justifyContent: 'center',
    },
    iconSmallContainer: {
        display: 'flex',
        flexDirection: 'row',
        gap: 0,
        marginRight: 10,
        justifyContent: 'center',
    },
    choiceWrapper: {
        maxHeight: Dimensions.get('window').height * 0.8,
        width: '100%',
        flexShrink: 1,
        ...surfaces.inset,
        overflow: 'hidden',
    },
    choiceItem: {
        padding: 15,
        paddingVertical: 20,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    choiceText: {
        fontSize: 16,
    },
    logo: {
        width: 25,
        height: 25,
        resizeMode: 'contain',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        width: '90%',
        ...surfaces.card,
        padding: spacerS,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
});

export default CustomDropDown;
export type { DropDownData };
export { DropDownType }