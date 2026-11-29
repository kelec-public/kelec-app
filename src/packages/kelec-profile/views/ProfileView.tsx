import { useCallback, useContext, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Color from 'color';
import commonStyles from '../../../lib/graphics/commonStyle';
import MainContext from '../../../lib/Contexts/MainContext';
import Text from '../../../screen/Common/CustomText';
import { Fonts } from '../../../../theme/typography';
import { useProfileController } from '../controllers/useProfileController';
import ProfileHeader from './ProfileHeader';
import FeaturedCarCard from './FeaturedCarCard';
import CarTile from './CarTile';
import ProfileActionsBar from './ProfileActionsBar';
import ReorderCarsModal from './ReorderCarsModal';
import { CarImageHandle } from './CarImage';
import { measureInWindow } from '../controllers/useCarFlight';

const BAR_MARGIN = 10;
/** Hauteur du fondu au-dessus des boutons. */
const FADE_HEIGHT = 50;
/** Au-delà, l'écran « Modifier l'ordre » se ferme même si une image de la page compte n'est pas encore affichée. */
const IMAGES_SHOWN_TIMEOUT_MS = 1000;

/** Onglet « Compte » : la première voiture en grand, les autres dans « Mes véhicules », et la barre d'actions en bas. */
function ProfileView(): React.JSX.Element {
    const theme = useTheme();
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

    // images affichées, par place : « place:VIN ». À la fermeture de « Modifier l'ordre », les copies volantes
    // restent posées jusqu'à ce que les vraies images soient affichées à leur place (sinon : un flash, surtout sur Android)
    const shownImages = useRef(new Set<string>()).current;
    const shownCallbacks = useRef(new Map<string, (shown: boolean) => void>()).current;
    const onImageShown = (index: number, vin: string) => {
        const key = `${index}:${vin}`;
        let callback = shownCallbacks.get(key);
        if (!callback) {
            // fonction stable par place et par voiture : CarImage s'en sert dans un effet
            callback = (shown: boolean) => (shown ? shownImages.add(key) : shownImages.delete(key));
            shownCallbacks.set(key, callback);
        }
        return callback;
    };
    const waitForImagesShown = useCallback((vins: string[]) => new Promise<void>(resolve => {
        const deadline = Date.now() + IMAGES_SHOWN_TIMEOUT_MS;
        const check = () => {
            const allShown = vins.every((vin, index) => shownImages.has(`${index}:${vin}`));
            if (allShown || Date.now() > deadline) resolve();
            else requestAnimationFrame(check);
        };
        check();
    }), [shownImages]);

    return (
        <View
            testID='profileView'
            style={[commonStyles.flex, { backgroundColor: theme.colors.background }]}
        >
            {/* gauche / droite : en paysage, l'encoche ou la caméra sont sur un côté */}
            <SafeAreaView style={[commonStyles.flex]} edges={['top', 'left', 'right']}>
                <ProfileHeader />
                <View style={commonStyles.navSeparator} />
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
                            onDelete={() => controller.confirmDelete(featured)}
                            imageRef={image => { imageSlots.current[0] = image; }}
                            hideImage={imagesAway}
                            onImageShownChange={onImageShown(0, featured.carModel.getVin())}
                        />
                    )}
                    {others.length > 0 && (
                        <>
                            <Text testID="profileMyVehiclesTitle" style={styles.sectionTitle}>{languageHandler.getTranslation("myVehicles")}</Text>
                            <View style={styles.grid}>
                                {others.map((car, index) => {
                                    const vin = car.carModel.getVin();
                                    return (
                                        <CarTile
                                            key={vin}
                                            carModel={car.carModel}
                                            onRename={name => controller.renameCar(vin, name)}
                                            onDelete={() => controller.confirmDelete(car)}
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
                    colors={[Color(theme.colors.background).alpha(0).toString(), theme.colors.background]}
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
        </View>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingTop: 15,
        paddingHorizontal: 20,
    },
    sectionTitle: {
        fontFamily: Fonts.light,
        fontSize: 16,
        textTransform: 'uppercase',
        marginTop: 25,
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
        left: 20,
        right: 20,
    },
});

export default ProfileView;
