import { ComponentRef, useContext, useEffect, useRef, useState } from "react";
import { Animated, Easing, Image, Modal, ScrollView, StyleSheet, TouchableOpacity, View, useColorScheme } from "react-native";
import { SafeAreaProvider, initialWindowMetrics, useSafeAreaInsets } from "react-native-safe-area-context";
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
import { Flight, measureInWindow, useCarFlight } from "../controllers/useCarFlight";
import { useCarImages } from "../controllers/useCarImages";
import { Rect } from "../services/flight";
import { borderColour } from "./profileStyles";

const ROW_HEIGHT = 66;
const ROW_GAP = 10;
const ROW_STEP = ROW_HEIGHT + ROW_GAP;
const ROW_BORDER = 1;

const IMAGE_WIDTH = 104;
const IMAGE_HEIGHT = 58;
const IMAGE_LEFT = 12;
const IMAGE_SIZE = { width: IMAGE_WIDTH, height: IMAGE_HEIGHT };

/** Ressort de l'ouverture (sans rebond visible). */
const spring = (value: Animated.Value, toValue: number) => Animated.spring(value, {
    toValue,
    useNativeDriver: true,
    stiffness: 200,
    damping: 26,
    mass: 1,
    restDisplacementThreshold: 0.001,
    restSpeedThreshold: 0.001,
});

/** Animation de la fermeture (fond, vol du retour). */
const closing = (value: Animated.Value, toValue: number) => Animated.timing(value, {
    toValue,
    duration: 380,
    easing: Easing.inOut(Easing.cubic),
    useNativeDriver: true,
});

/** Se résout à l'image suivante. */
const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

/** Lance une animation et se résout à sa fin. */
const play = (animation: Animated.CompositeAnimation) => new Promise<void>(resolve => animation.start(() => resolve()));

type Props = {
    readonly cars: GarageCar[];
    readonly visible: boolean;
    /** Emplacements des images de voiture sur la page compte, dans l'ordre des voitures (0 : grande carte). */
    readonly measureImageSlots: () => Promise<(Rect | undefined)[]>;
    /** Vrai tant que les images sont dans l'écran « Modifier l'ordre » : la page compte cache les siennes. */
    readonly onImagesAwayChange: (away: boolean) => void;
    /** Se résout quand la page compte affiche ces voitures (dans cet ordre) à leur place. */
    readonly waitForImagesShown: (vins: string[]) => Promise<void>;
    readonly onClose: () => void;
    readonly onConfirm: (vins: string[]) => void;
}

type ContentProps = Props & {
    readonly onHidden: () => void;
}

/** Écran « Modifier l'ordre » : monter / descendre les voitures, puis confirmer. La première est mise en avant dans l'app. */
function ReorderCarsModal(props: Props): React.JSX.Element {
    // la modale reste affichée pendant l'animation de fermeture
    const [mounted, setMounted] = useState(props.visible);
    // un contenu neuf à chaque ouverture, même si la fermeture précédente s'anime encore
    const [session, setSession] = useState(0);
    useEffect(() => {
        if (!props.visible) return;
        setMounted(true);
        setSession(current => current + 1);
    }, [props.visible]);

    return (
        <Modal
            transparent
            animationType="none"
            // Android : la modale commence en haut de l'écran, comme les mesures des images (measureInWindow)
            statusBarTranslucent
            visible={mounted}
            onRequestClose={props.onClose}
        >
            {/* les marges de l'écran se lisent sous un SafeAreaProvider propre à la modale */}
            {/* initialMetrics : les vraies marges dès le premier affichage, sans saut de l'en-tête */}
            <SafeAreaProvider initialMetrics={initialWindowMetrics}>
                <ReorderCarsContent key={session} {...props} onHidden={() => setMounted(false)} />
            </SafeAreaProvider>
        </Modal>
    );
}

function ReorderCarsContent({ cars, visible, measureImageSlots, onImagesAwayChange, waitForImagesShown, onClose, onConfirm, onHidden }: ContentProps): React.JSX.Element {
    const isDarkMode = useColorScheme() === 'dark';
    const theme = useTheme();
    const { languageHandler } = useContext(MainContext);
    const { top, bottom, left, right } = useSafeAreaInsets();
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

    // --- transition : les images des voitures volent de la page compte jusqu'à leur ligne, et inversement ---
    const initialVins = useRef(cars.map(car => car.carModel.getVin())).current;
    const images = useCarImages(initialVins);
    const flight = useCarFlight(IMAGE_SIZE);
    const reveal = useRef(new Animated.Value(0)).current; // fond assombri et cartes de l'écran
    const [slots, setSlots] = useState<(Rect | undefined)[]>();
    // la liste est mesurée juste avant chaque vol, pas à son premier affichage : la marge du haut (encoche)
    // et donc la place de la liste peuvent encore changer après coup, sans que la liste reçoive un nouvel onLayout
    const [listLaidOut, setListLaidOut] = useState(false);
    const measureList = async () => {
        // une image plus tard : la mise en page de l'écran est appliquée à l'écran
        await nextFrame();
        return measureInWindow(listRef.current);
    };

    // contenu remplacé (nouvelle ouverture pendant la fermeture) : ses animations en cours ne doivent plus rien changer
    const alive = useRef(true);
    useEffect(() => () => {
        alive.current = false;
    }, []);
    const listRef = useRef<ComponentRef<typeof View>>(null);
    const confirmed = useRef(false);
    const opened = useRef(false);

    useEffect(() => {
        measureImageSlots().then(setSlots);
    }, [measureImageSlots]);

    /** Emplacement de l'image de la ligne `index` (lignes de hauteur fixe, placées en absolu). */
    const rowImageRect = (origin: Rect, index: number): Rect => ({
        x: origin.x + ROW_BORDER + IMAGE_LEFT,
        y: origin.y + index * ROW_STEP + (ROW_HEIGHT - IMAGE_HEIGHT) / 2,
        width: IMAGE_WIDTH,
        height: IMAGE_HEIGHT,
    });

    const flightsBetween = (origin: Rect, slotIndexOf: (vin: string, rowIndex: number) => number, toRows: boolean): Flight[] =>
        controller.order.flatMap((car, rowIndex) => {
            const vin = car.carModel.getVin();
            const slot = slots?.[slotIndexOf(vin, rowIndex)];
            const image = images?.get(vin);
            if (!slot || !image) return [];
            const row = rowImageRect(origin, rowIndex);
            return [{ vin, uri: image.uri, aspect: image.aspect, from: toRows ? slot : row, to: toRows ? row : slot }];
        });

    // ouverture : dès que tout est mesuré et que les images sont chargées
    const open = async () => {
        const listOrigin = await measureList();
        if (!alive.current) return;
        onImagesAwayChange(true);
        spring(reveal, 1).start();
        const flights = listOrigin ? flightsBetween(listOrigin, vin => initialVins.indexOf(vin), true) : [];
        await flight.fly(flights, value => spring(value, 1));
    };

    // fermeture : chaque image retourne à sa place sur la page compte (la nouvelle, si l'ordre a été confirmé)
    const close = async () => {
        // mesurée à nouveau : la liste a pu défiler
        const listOrigin = opened.current ? await measureList() : undefined;
        const slotIndexOf = (vin: string, rowIndex: number) => confirmed.current ? rowIndex : initialVins.indexOf(vin);
        const flights = listOrigin ? flightsBetween(listOrigin, slotIndexOf, false) : [];
        await Promise.all([
            play(closing(reveal, 0)),
            // les copies restent posées à l'arrivée, par-dessus les vraies images
            flight.fly(flights, value => closing(value, 1), true),
        ]);
        if (!alive.current) return;
        // les vraies images réapparaissent sous les copies, puis la modale (et ses copies) disparaît
        onImagesAwayChange(false);
        if (flights.length > 0) await waitForImagesShown(confirmed.current ? controller.vins() : initialVins);
        if (alive.current) onHidden();
    };

    useEffect(() => {
        if (!visible || opened.current || !slots || !listLaidOut || !images) return;
        opened.current = true;
        open();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible, slots, listLaidOut, images]);

    useEffect(() => {
        if (!visible) close();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible]);

    const rowImagesHidden = flight.isFlying || !opened.current;

    const surface = { backgroundColor: theme.colors.primaryContainer, borderColor: borderColour(isDarkMode) };
    const iconColour = getBlackColour(isDarkMode);

    return (
        <View testID="reorderCarsModal" style={styles.fill} pointerEvents={visible ? 'auto' : 'none'}>
            <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: reveal }]} />
            <Animated.View style={[styles.fill, { opacity: reveal }]}>
                {/* marge du haut lue en JS (initialMetrics) et non par une SafeAreaView native : celle-ci applique sa marge
                    quand elle veut, parfois après la mesure de la liste, qui serait alors trop haute pour les images volantes */}
                <View style={[styles.header, surface, { paddingTop: top, paddingLeft: left, paddingRight: right }]}>
                    <View style={styles.headerContent}>
                        <Icon name="swap-vert" size={24} color={iconColour} />
                        <Text style={styles.title} numberOfLines={1}>{languageHandler.getTranslation("changeOrder")}</Text>
                        <TouchableOpacity testID="reorderCloseButton" onPress={onClose} hitSlop={10}>
                            <Icon name="close" size={28} color={iconColour} />
                        </TouchableOpacity>
                    </View>
                </View>

                <ScrollView contentContainerStyle={styles.list}>
                    {/* lignes placées en absolu : elles glissent jusqu'à leur nouvelle place (useRowPositions) */}
                    <View
                        ref={listRef}
                        testID="reorderCarList"
                        onLayout={() => setListLaidOut(true)}
                        style={{ height: Math.max(controller.order.length * ROW_STEP - ROW_GAP, 0) }}
                    >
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
                                    {/* pendant le vol, c'est la copie volante qui est affichée */}
                                    <Image
                                        testID="reorderCarImage"
                                        style={[styles.image, rowImagesHidden && styles.hidden]}
                                        source={{ uri: images?.get(vin)?.uri ?? '' }}
                                    />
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
                        onPress={() => {
                            confirmed.current = true;
                            onConfirm(controller.vins());
                        }}
                    />
                </View>
            </Animated.View>

            {flight.flights.map(item => (
                <Animated.Image
                    key={item.vin}
                    testID="reorderFlyingImage"
                    pointerEvents="none"
                    source={{ uri: item.uri }}
                    style={[styles.flyingImage, flight.styleOf(item)]}
                />
            ))}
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
    fill: {
        flex: 1,
    },
    hidden: {
        opacity: 0,
    },
    backdrop: {
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
    },
    flyingImage: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: IMAGE_WIDTH,
        height: IMAGE_HEIGHT,
        resizeMode: 'contain',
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
        width: IMAGE_WIDTH,
        height: IMAGE_HEIGHT,
        marginLeft: IMAGE_LEFT,
        resizeMode: 'contain',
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
