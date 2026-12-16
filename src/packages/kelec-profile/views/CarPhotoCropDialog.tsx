import { surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { ComponentRef, useContext, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { GestureDetector, GestureHandlerRootView, usePanGesture, usePinchGesture, useSimultaneousGestures } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import Text from "../../../screen/Common/CustomText";
import MainContext from "../../../lib/Contexts/MainContext";
import Button from "../../kelec-model/view/Button";
import Dialog from "../../kelec-model/view/Dialog";
import { CarPhotoCrop, CarPhotoShape } from "../../kelec-garage";
import { CarPhoto } from "../services/pickCarPhoto";
import { captureCarPhoto } from "../services/captureCarPhoto";
import { clampOffset, clampZoom, coverSize, zoomAround } from "../services/cropGeometry";

type Props = {
    /** Photo à recadrer ; la fenêtre est fermée sans photo. */
    readonly photo: CarPhoto | undefined;
    /** Cadrage de départ (photo déjà recadrée qu'on ajuste) ; sinon centrée, sans zoom, carrée. */
    readonly initialCrop?: CarPhotoCrop;
    readonly onCancel: () => void;
    /** Photo recadrée (base64) et cadrage, pour pouvoir le reprendre. */
    readonly onConfirm: (image: string, crop: CarPhotoCrop) => void;
    readonly onError: () => void;
}

/**
 * Recadrage de la photo choisie pour une voiture : on la déplace (glisser) et on zoome (pincer) dans un cadre carré,
 * puis on choisit la forme, carrée ou ronde. L'image enregistrée est le contenu du cadre, avec sa forme.
 */
function CarPhotoCropDialog({ photo, initialCrop, onCancel, onConfirm, onError }: Props): React.JSX.Element {
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);
    const frameRef = useRef<ComponentRef<typeof View>>(null);
    const [frame, setFrame] = useState(0);
    const [shape, setShape] = useState<CarPhotoShape>('square');
    const [isSaving, setIsSaving] = useState(false);

    // valeurs lues par les gestes (thread UI)
    const frameSize = useSharedValue(0);
    const cover = useSharedValue({ width: 0, height: 0 });
    const zoom = useSharedValue(1);
    const offsetX = useSharedValue(0);
    const offsetY = useSharedValue(0);

    const displayed = photo ? coverSize(photo, frame) : { width: 0, height: 0 };

    // chaque ouverture repart du cadrage donné (ou centrée, sans zoom, carrée)
    useEffect(() => {
        if (!photo) return;
        setShape(initialCrop?.shape ?? 'square');
        setIsSaving(false);
    }, [photo, initialCrop]);

    // le décalage est enregistré en fraction du cadre : il ne s'applique qu'une fois le cadre mesuré
    useEffect(() => {
        if (!photo || frame <= 0) return;
        const size = coverSize(photo, frame);
        const nextZoom = clampZoom(initialCrop?.zoom ?? 1);
        zoom.value = nextZoom;
        offsetX.value = clampOffset((initialCrop?.x ?? 0) * frame, size.width, nextZoom, frame);
        offsetY.value = clampOffset((initialCrop?.y ?? 0) * frame, size.height, nextZoom, frame);
    }, [photo, initialCrop, frame, zoom, offsetX, offsetY]);

    useEffect(() => {
        frameSize.value = frame;
        cover.value = displayed;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [frame, displayed.width, displayed.height]);

    const pan = usePanGesture({
        onUpdate: event => {
            'worklet';
            offsetX.value = clampOffset(offsetX.value + event.changeX, cover.value.width, zoom.value, frameSize.value);
            offsetY.value = clampOffset(offsetY.value + event.changeY, cover.value.height, zoom.value, frameSize.value);
        },
    });

    const pinch = usePinchGesture({
        onUpdate: event => {
            'worklet';
            const next = clampZoom(zoom.value * event.scaleChange);
            const ratio = next / zoom.value;
            const half = frameSize.value / 2;
            zoom.value = next;
            offsetX.value = clampOffset(zoomAround(offsetX.value, event.focalX - half, ratio), cover.value.width, next, frameSize.value);
            offsetY.value = clampOffset(zoomAround(offsetY.value, event.focalY - half, ratio), cover.value.height, next, frameSize.value);
        },
    });

    const gestures = useSimultaneousGestures(pan, pinch);

    const imageStyle = useAnimatedStyle(() => ({
        transform: [
            { translateX: offsetX.value },
            { translateY: offsetY.value },
            { scale: zoom.value },
        ],
    }));

    const confirm = async () => {
        setIsSaving(true);
        const image = await captureCarPhoto(frameRef, shape);
        const crop: CarPhotoCrop = {
            zoom: zoom.value,
            x: frame > 0 ? offsetX.value / frame : 0,
            y: frame > 0 ? offsetY.value / frame : 0,
            shape,
        };
        if (image) onConfirm(image, crop);
        else onError();
    };

    return (
        <Dialog
            visible={photo !== undefined}
            icon="crop"
            title={languageHandler.getTranslation("carPhotoCropTitle")}
            onClose={onCancel}
            closeTestID="carPhotoCropCancel"
            actions={(
                <Button
                    testID="carPhotoCropConfirm"
                    text={languageHandler.getTranslation("confirm")}
                    onPress={confirm}
                    isLoading={isSaving}
                    disabled={isSaving}
                />
            )}
        >
            {/* une fenêtre (Modal) a besoin de sa propre racine pour les gestes, sur Android */}
            <GestureHandlerRootView style={styles.content}>
                <View
                    style={[styles.area, { backgroundColor: colours.surface }]}
                    onLayout={event => setFrame(Math.floor(event.nativeEvent.layout.width))}
                >
                    <GestureDetector gesture={gestures}>
                        {/* le cadre est l'image enregistrée : rien d'autre dedans, fond transparent */}
                        <View
                            ref={frameRef}
                            testID="carPhotoCropFrame"
                            collapsable={false}
                            style={[styles.frame, shape === 'round' && { borderRadius: frame / 2 }]}
                        >
                            {photo && frame > 0 && (
                                <Animated.Image
                                    source={{ uri: `data:image/jpeg;base64,${photo.image}` }}
                                    style={[
                                        styles.image,
                                        {
                                            width: displayed.width,
                                            height: displayed.height,
                                            left: (frame - displayed.width) / 2,
                                            top: (frame - displayed.height) / 2,
                                        },
                                        imageStyle,
                                    ]}
                                />
                            )}
                        </View>
                    </GestureDetector>
                </View>
                <Text style={[styles.hint, { color: colours.secondaryText }]}>
                    {languageHandler.getTranslation("carPhotoCropHint")}
                </Text>
                <ShapeToggle shape={shape} onChange={setShape} />
            </GestureHandlerRootView>
        </Dialog>
    );
}

const SHAPES: { shape: CarPhotoShape; labelKey: string; testID: string }[] = [
    { shape: 'square', labelKey: 'carPhotoShapeSquare', testID: 'carPhotoShapeSquare' },
    { shape: 'round', labelKey: 'carPhotoShapeRound', testID: 'carPhotoShapeRound' },
];

/** Choix « Carrée » / « Ronde ». */
function ShapeToggle({ shape, onChange }: { readonly shape: CarPhotoShape; readonly onChange: (shape: CarPhotoShape) => void }): React.JSX.Element {
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);

    return (
        <View style={[surfaces.segments, { backgroundColor: colours.surface }]}>
            {SHAPES.map(option => {
                const selected = option.shape === shape;
                return (
                    <Pressable
                        key={option.shape}
                        testID={option.testID}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => onChange(option.shape)}
                        style={[surfaces.segment, selected && [surfaces.selected, { backgroundColor: colours.selected }]]}
                    >
                        <Text style={[styles.segmentLabel, { color: selected ? colours.text : colours.secondaryText }]}>
                            {languageHandler.getTranslation(option.labelKey)}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    content: {
        gap: 12,
    },
    area: {
        width: '100%',
        // angles droits : l'aperçu montre exactement l'image enregistrée
        aspectRatio: 1,
        overflow: 'hidden',
    },
    frame: {
        flex: 1,
        overflow: 'hidden',
        backgroundColor: 'transparent',
    },
    image: {
        position: 'absolute',
    },
    hint: {
        textAlign: 'center',
        fontSize: 13,
    },
    segmentLabel: {
        textAlign: 'center',
        fontSize: 13,
    },
});

export default CarPhotoCropDialog;
