import { cardSpacing, surfaces, useSurfaceColours } from "../../kelec-model/view/surfaces";
import { useCallback, useContext, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Color from 'color';
import commonStyles from '../../../lib/graphics/commonStyle';
import MainContext from '../../../lib/Contexts/MainContext';
import Text from '../../../screen/Common/CustomText';
import { useProfileController } from '../controllers/useProfileController';
import ProfileHeader from './ProfileHeader';
import CarPhotoCropDialog from './CarPhotoCropDialog';
import FeaturedCarCard from './FeaturedCarCard';
import CarTile from './CarTile';
import ProfileActionsBar from './ProfileActionsBar';
import ReorderCarsModal from './ReorderCarsModal';
import { CarImageHandle } from './CarImage';
import { measureInWindow } from '../controllers/useCarFlight';
import { useShownImages } from '../controllers/useShownImages';

const BAR_MARGIN = 10;
/** Hauteur du fondu au-dessus des boutons. */
const FADE_HEIGHT = 50;

/** Onglet « Compte » : la première voiture en grand, les autres dans « Mes véhicules », et la barre d'actions en bas. */
function ProfileView(): React.JSX.Element {
    const colours = useSurfaceColours();
    const { languageHandler } = useContext(MainContext);
    const controller = useProfileController();
    const { cars } = controller;
    const [featured, ...others] = cars;

    // iOS : la marge du bas comprend la barre d'onglets flottante (voir docs/tab-bar.md) ;
    // Android : la barre d'onglets réserve déjà sa hauteur
    const { bottom } = useSafeAreaInsets();
    const barBottom = (Platform.OS === 'ios' ? bottom : 0) + BAR_MARGIN;
    const [barHeight, setBarHeight] = useState(0);

    // images des voitures par place (0 : grande carte) : elles volent vers l'écran « Modifier l'ordre » et en reviennent
    const imageSlots = useRef<(CarImageHandle | null)[]>([]);
    const measureImageSlots = useCallback(() => Promise.all(cars.map((_, index) => measureInWindow(imageSlots.current[index]))), [cars]);
    const [imagesAway, setImagesAway] = useState(false);

    const { onImageShown, waitForImagesShown } = useShownImages();

    return (
        <View
            testID='profileView'
            style={[commonStyles.flex, { backgroundColor: colours.background }]}
        >
            {/* gauche / droite : en paysage, l'encoche ou la caméra sont sur un côté */}
            <SafeAreaView style={[commonStyles.flex]} edges={['top', 'left', 'right']}>
                <ProfileHeader />
                <ScrollView
                    style={commonStyles.flex}
                    contentContainerStyle={[styles.content, { paddingBottom: barHeight + 2 * BAR_MARGIN }]}
                    // iOS : le contenu défile sous la barre d'onglets flottante, sans que le bas soit caché
                    contentInsetAdjustmentBehavior="automatic"
                >
                    {featured && (
                        <FeaturedCarCard
                            carModel={featured.carModel}
                            onRename={name => controller.renameCar(featured.carModel.getVin(), name)}
                            onDelete={() => controller.deleteCar(featured)}
                            onChangeImage={() => controller.changeCarImage(featured.carModel.getVin())}
                            onPressImage={() => controller.adjustCarImage(featured.carModel.getVin())}
                            imageRef={image => { imageSlots.current[0] = image; }}
                            hideImage={imagesAway}
                            onImageShownChange={onImageShown(0, featured.carModel.getVin())}
                        />
                    )}
                    {others.length > 0 && (
                        <>
                            <Text testID="profileMyVehiclesTitle" style={[styles.sectionTitle, { color: colours.text }]}>{languageHandler.getTranslation("myVehicles")}</Text>
                            <View style={styles.grid}>
                                {others.map((car, index) => {
                                    const vin = car.carModel.getVin();
                                    return (
                                        <CarTile
                                            key={vin}
                                            carModel={car.carModel}
                                            onRename={name => controller.renameCar(vin, name)}
                                            onDelete={() => controller.deleteCar(car)}
                                            onChangeImage={() => controller.changeCarImage(vin)}
                                            onPressImage={() => controller.adjustCarImage(vin)}
                                            imageRef={image => { imageSlots.current[index + 1] = image; }}
                                            hideImage={imagesAway}
                                            onImageShownChange={onImageShown(index + 1, vin)}
                                        />
                                    );
                                })}
                            </View>
                        </>
                    )}
                </ScrollView>
                {/* fondu derrière les boutons : en défilant, les cartes s'effacent au lieu de passer sèchement dessous */}
                <LinearGradient
                    pointerEvents="none"
                    colors={[Color(colours.background).alpha(0).toString(), colours.background]}
                    locations={[0, FADE_HEIGHT / (FADE_HEIGHT + barHeight / 2)]}
                    style={[styles.fade, { height: barBottom + barHeight + FADE_HEIGHT }]}
                />
                <View
                    style={[styles.bar, { bottom: barBottom }]}
                    onLayout={event => setBarHeight(event.nativeEvent.layout.height)}
                >
                    <ProfileActionsBar
                        canReorder={controller.hasMultipleCars}
                        onAddCar={controller.openAddCar}
                        onReorder={controller.openReorder}
                    />
                </View>
            </SafeAreaView>
            <ReorderCarsModal
                cars={cars}
                visible={controller.isReordering}
                measureImageSlots={measureImageSlots}
                waitForImagesShown={waitForImagesShown}
                onImagesAwayChange={setImagesAway}
                onClose={controller.closeReorder}
                onConfirm={controller.saveOrder}
            />
            <CarPhotoCropDialog
                photo={controller.photoCrop?.photo}
                initialCrop={controller.photoCrop?.crop}
                onCancel={controller.cancelPhotoCrop}
                onConfirm={controller.saveCroppedPhoto}
                onError={controller.failPhotoCrop}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingTop: cardSpacing.gap,
        paddingHorizontal: cardSpacing.inset,
    },
    sectionTitle: {
        ...surfaces.sectionTitle,
        marginTop: 20,
        marginBottom: 10,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: 10,
    },
    fade: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
    },
    bar: {
        position: 'absolute',
        left: cardSpacing.inset,
        right: cardSpacing.inset,
    },
});

export default ProfileView;
