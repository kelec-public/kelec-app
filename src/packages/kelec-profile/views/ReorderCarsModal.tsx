import { useContext, useRef, useState } from "react";
import { Animated, Modal, ScrollView, StyleSheet, TouchableOpacity, View, useColorScheme } from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@react-navigation/native";
import Icon from 'react-native-vector-icons/MaterialIcons';
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import { CAR_MAKER_DISPLAY, MoveDirection } from "../../../lib/clients/accounts/account";
import { getBlackColour } from "../../../lib/graphics/utils";
import { Fonts } from "../../../../theme/typography";
import Button from "../../kelec-model/view/Button";
import { GarageCar } from "../controllers/useProfileController";
import { useReorderController } from "../controllers/useReorderController";
import { useRowPositions } from "../controllers/useRowPositions";
import CarImage from "./CarImage";
import { borderColour } from "./profileStyles";

const ROW_HEIGHT = 66;
const ROW_GAP = 10;
const ROW_STEP = ROW_HEIGHT + ROW_GAP;

type ContentProps = {
    readonly cars: GarageCar[];
    readonly visible: boolean;
    readonly onClose: () => void;
    readonly onConfirm: (vins: string[]) => void;
}

/** Écran « Modifier l'ordre » : monter / descendre les voitures, puis confirmer. La première est mise en avant dans l'app. */
function ReorderCarsModal(props: ContentProps): React.JSX.Element {
    return (
        <Modal transparent animationType="slide" visible={props.visible} onRequestClose={props.onClose}>
            {/* les marges de l'écran se lisent sous un SafeAreaProvider propre à la modale */}
            <SafeAreaProvider>
                <ReorderCarsContent {...props} />
            </SafeAreaProvider>
        </Modal>
    );
}

function ReorderCarsContent({ cars, visible, onClose, onConfirm }: ContentProps): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);
    const { bottom } = useSafeAreaInsets();
    const controller = useReorderController(cars, visible);

    const positionOf = useRowPositions(controller.order.map(car => car.carModel.getVin()), ROW_STEP);

    // la voiture déplacée grossit un peu pendant qu'elle glisse, pour qu'on la suive des yeux
    const [lastMovedVin, setLastMovedVin] = useState<string>();
    const lift = useRef(new Animated.Value(1)).current;
    const move = (vin: string, index: number, direction: MoveDirection) => {
        setLastMovedVin(vin);
        lift.setValue(1);
        Animated.sequence([
            Animated.timing(lift, { toValue: 1.03, duration: 120, useNativeDriver: true }),
            Animated.timing(lift, { toValue: 1, duration: 180, useNativeDriver: true }),
        ]).start();
        controller.move(index, direction);
    };

    const surface = { backgroundColor: theme.colors.primaryContainer, borderColor: borderColour(isDarkMode) };
    const iconColour = getBlackColour(isDarkMode);

    return (
        <View testID="reorderCarsModal" style={styles.overlay}>
            <SafeAreaView edges={['top', 'left', 'right']} style={[styles.header, surface]}>
                <View style={styles.headerContent}>
                    <Icon name="swap-vert" size={24} color={iconColour} />
                    <Text style={styles.title} numberOfLines={1}>{languageHandler.getTranslation("changeOrder")}</Text>
                    <TouchableOpacity testID="reorderCloseButton" onPress={onClose} hitSlop={10}>
                        <Icon name="close" size={28} color={iconColour} />
                    </TouchableOpacity>
                </View>
            </SafeAreaView>

            <ScrollView contentContainerStyle={styles.list}>
                {/* lignes placées en absolu : elles glissent jusqu'à leur nouvelle place (useRowPositions) */}
                <View style={{ height: Math.max(controller.order.length * ROW_STEP - ROW_GAP, 0) }}>
                    {controller.order.map((car, index) => {
                        const carModel = car.carModel;
                        const vin = carModel.getVin();
                        const isLastMoved = vin === lastMovedVin;
                        return (
                            <Animated.View
                                key={vin}
                                testID="reorderCarRow"
                                style={[
                                    styles.row,
                                    surface,
                                    {
                                        // la voiture déplacée passe au-dessus de celle qu'elle croise
                                        zIndex: isLastMoved ? 1 : 0,
                                        transform: [
                                            { translateY: positionOf(vin) },
                                            { scale: isLastMoved ? lift : 1 },
                                        ],
                                    },
                                ]}
                            >
                                <CarImage vin={vin} style={styles.image} />
                                <View style={styles.names}>
                                    <Text style={styles.maker} numberOfLines={1}>{CAR_MAKER_DISPLAY[carModel.getCarmaker()]}</Text>
                                    <Text testID="reorderCarModel" style={styles.model} numberOfLines={1}>{carModel.getModel()}</Text>
                                </View>
                                <MoveButton
                                    testID="moveTheCarUp"
                                    icon="keyboard-arrow-up"
                                    disabled={index === 0}
                                    onPress={() => move(vin, index, MoveDirection.UP)}
                                />
                                <MoveButton
                                    testID="moveTheCarDown"
                                    icon="keyboard-arrow-down"
                                    disabled={index === controller.order.length - 1}
                                    onPress={() => move(vin, index, MoveDirection.DOWN)}
                                />
                            </Animated.View>
                        );
                    })}
                </View>
            </ScrollView>

            <View style={[styles.footer, surface, { paddingBottom: Math.max(bottom, 12) }]}>
                <Button
                    testID="reorderConfirmButton"
                    text={languageHandler.getTranslation("confirmChanges")}
                    disabled={!controller.hasChanges}
                    onPress={() => onConfirm(controller.vins())}
                />
            </View>
        </View>
    );
}

type MoveButtonProps = {
    readonly testID: string;
    readonly icon: string;
    readonly disabled: boolean;
    readonly onPress: () => void;
}

function MoveButton({ testID, icon, disabled, onPress }: MoveButtonProps): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    return (
        <TouchableOpacity
            testID={testID}
            onPress={onPress}
            disabled={disabled}
            hitSlop={4}
            style={[styles.moveButton, { borderColor: borderColour(isDarkMode), opacity: disabled ? 0.3 : 1 }]}
        >
            <Icon name={icon} size={22} color={getBlackColour(isDarkMode)} />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
    },
    header: {
        borderBottomWidth: 2,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    title: {
        flex: 1,
        fontFamily: Fonts.bold,
        fontSize: 18,
    },
    list: {
        padding: 10,
    },
    row: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: ROW_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingRight: 12,
        borderWidth: 1,
        borderRadius: 2,
    },
    image: {
        width: 104,
        height: 58,
        marginLeft: 12,
    },
    names: {
        flex: 1,
    },
    maker: {
        fontFamily: Fonts.light,
        fontSize: 12,
    },
    model: {
        fontFamily: Fonts.regular,
        fontSize: 16,
    },
    moveButton: {
        width: 28,
        height: 28,
        borderWidth: 1,
        borderRadius: 5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    footer: {
        borderTopWidth: 2,
        paddingTop: 12,
        paddingHorizontal: 20,
    },
});

export default ReorderCarsModal;
