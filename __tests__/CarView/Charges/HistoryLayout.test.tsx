import AsyncStorage from "@react-native-async-storage/async-storage";
import App from "../../../App";
import RenaultCar from "../../../src/lib/clients/cars/renaultCar";
import Account, { CarMaker } from "../../../src/lib/clients/accounts/account";
import { act, render, waitFor, screen, userEvent, fireEvent, within } from "@testing-library/react-native";
import UserAccount from "../../../src/lib/clients/accounts/userAccount";
import { Alert, StyleSheet } from "react-native";
import { formatPrice } from "../../../src/packages/kelec-charge-cost";

jest.useFakeTimers();

beforeEach(async () => {
    await AsyncStorage.clear();
    const car1 = new RenaultCar('vin1', 'model1', 'image1', CarMaker.RENAULT, 'AA0001AA');
    const account: Account = new Account('email', 'passwod', CarMaker.RENAULT, car1);
    const userAccount: UserAccount = new UserAccount([account]);
    await AsyncStorage.setItem('account', JSON.stringify(userAccount));
    await AsyncStorage.setItem('kelecNextGen', "true");
    await AsyncStorage.setItem('appPreferences', JSON.stringify({ highlightDCCharges: true }));
});

const mockGetBatteryStatus = jest.fn();
const mockGetChargesHistory = jest.fn();

jest.mock('../../../src/lib/clients/carMakers/renaultClient', () => {
    return jest.fn().mockImplementation(() => {
        return {
            getSocLevels: jest.fn().mockResolvedValue({ status: 'unavailable' }),
            getBatteryStatus: mockGetBatteryStatus,
            getCockpit: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getLocation: jest.fn().mockResolvedValue({
                hasError: true
            }),
            getChargesHistory: mockGetChargesHistory
        }
    });
});

jest.spyOn(Alert, 'alert').mockImplementation(() => { });



const mockJSONBatteryStatus = require('../mocks/mockRenaultBattery.json');
// décembre 2023 : une charge DC le 22 (50 kWh), une charge AC le 23 (32,25 kWh) ; novembre : une charge
const mockJSONChargesHistory = require('../mocks/mockRenaultCharges.json');

const openHistory = async () => {
    mockGetBatteryStatus.mockResolvedValueOnce({ hasError: false, apiData: mockJSONBatteryStatus });
    mockGetChargesHistory.mockResolvedValueOnce({ hasError: false, apiData: mockJSONChargesHistory });

    const user = userEvent.setup();
    render(<App />);
    await user.press(await screen.findByTestId('ChargesCard'));
    await screen.findByTestId('ChargesView');
    await screen.findByTestId('yearSummary');
    return user;
};

const openLayoutPage = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.press(screen.getByTestId('openModal'));
    await user.press(await screen.findByTestId('customizeHistoryButton'));
    await screen.findByTestId('chargesHistoryLayoutView');
};

/** « Enregistrer » : enregistre et revient à l'historique. */
const closeLayoutPage = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.press(screen.getByTestId('saveLayoutButton'));
    await waitFor(() => expect(screen.queryByTestId('chargesHistoryLayoutView')).toBeNull());
};

const visibleOf = (items: { order: string[]; hidden: string[] }) => items.order.filter(id => !items.hidden.includes(id));

const storedLayout = async () => JSON.parse(await AsyncStorage.getItem('chargesHistoryLayout') ?? 'null');

/** Blocs affichés dans un éditeur, dans l'ordre. */
const editorBlocks = (block: 'summaryBlock' | 'chargeBlock') =>
    screen.getAllByTestId(new RegExp(`^${block}Card`)).map(card => card.props.testID.replace(`${block}Card`, ''));

/** testID des stats de la première carte de charge, dans l'ordre affiché. */
const firstCardStats = () => within(screen.getAllByTestId('chargeStats')[0])
    .queryAllByTestId(/^chargeStat(?!s$)/)
    .map(stat => stat.props.testID);

test('history layout: by default the history is unchanged and the page shows every card', async () => {
    const user = await openHistory();
    expect(screen.getAllByTestId('chargeIndexTitle').length).toBeGreaterThan(0);
    expect(firstCardStats()).toEqual(['chargeStatlength', 'chargeStatenergy', 'chargeStatlevelDelta', 'chargeStatpower']);

    await openLayoutPage(user);
    expect(screen.getByTestId('layoutSummarySection')).toBeDefined();
    expect(screen.getByTestId('layoutMonthSection')).toBeDefined();
    expect(screen.getByTestId('layoutChargeSection')).toBeDefined();
    // éditeur de la carte : modèle « Détaillé » ; pas de session V2G dans l'historique, pas de bloc V2G
    expect(screen.getByTestId('chargeCardPresetdetailed').props.accessibilityState.selected).toBe(true);
    expect(screen.getByTestId('chargeBlockCardenergy')).toBeDefined();
    expect(screen.queryByTestId('chargeBlockCardv2gCharged')).toBeNull();
    // anneau à gauche, hors de la grille
    expect(screen.getByTestId('chargeCardEditorRing')).toBeDefined();
    expect(screen.queryByTestId('chargeBlockCardgauge')).toBeNull();
});

test('history layout: the page also opens from the header button, next to the options', async () => {
    const user = await openHistory();
    await user.press(screen.getByTestId('customizeHistoryHeaderButton'));
    await screen.findByTestId('chargesHistoryLayoutView');
    await closeLayoutPage(user);
    // les options gardent leur bouton « Personnaliser l'affichage »
    await openLayoutPage(user);
});

test('history layout: hiding the summary and the month grouping', async () => {
    const user = await openHistory();
    await openLayoutPage(user);

    fireEvent(screen.getByTestId('layoutShowSummary'), 'valueChange', false);
    fireEvent(screen.getByTestId('layoutGroupByMonth'), 'valueChange', false);
    // les réglages des cartes masquées disparaissent
    await waitFor(() => expect(screen.queryByTestId('layoutSummarySection')).toBeNull());
    expect(screen.queryByTestId('layoutMonthSection')).toBeNull();
    // rien n'est enregistré avant « Enregistrer »
    expect(await storedLayout()).toBeNull();

    await closeLayoutPage(user);
    expect(await storedLayout()).toMatchObject({ showSummary: false, groupByMonth: false });
    expect(screen.queryByTestId('yearSummary')).toBeNull();
    // toutes les charges à la suite, sans en-tête de mois (novembre compris, qui était replié)
    expect(screen.queryByTestId('chargeIndexTitle')).toBeNull();
    expect(screen.getAllByTestId('ChargeCard')).toHaveLength(3);
});

test('history layout: summary editor, blocks hidden, moved, added, resized, and presets', async () => {
    const user = await openHistory();
    await openLayoutPage(user);
    expect(screen.getByTestId('summaryCardPresetdetailed').props.accessibilityState.selected).toBe(true);

    // « – » : le graphique et la durée sont masqués
    await user.press(screen.getByTestId('hideSummaryBlockCardchart'));
    await user.press(screen.getByTestId('hideSummaryBlockCardtime'));
    // réglages d'un bloc : l'énergie une place plus haut (avant le nombre de charges)
    await user.press(screen.getByTestId('pressSummaryBlockCardenergy'));
    await user.press(await screen.findByTestId('summaryBlockMoveUp'));
    await waitFor(() => expect(editorBlocks('summaryBlock')).toEqual(['energy', 'count']));
    await user.press(screen.getByTestId('summaryBlockSheetCloseButton'));

    // « Ajouter un bloc » : la répartition AC / DC ; pas de coût sans tarif ni prix saisi
    await user.press(screen.getByTestId('addSummaryBlockButton'));
    expect(screen.queryByTestId('showSummaryBlockcost')).toBeNull();
    await user.press(await screen.findByTestId('showSummaryBlockacDc'));
    await waitFor(() => expect(screen.getByTestId('summaryBlockCardacDc')).toBeDefined());
    await user.press(screen.getByTestId('addSummaryBlockSheetCloseButton'));

    // bouton de taille : le nombre de charges en petite tuile ; le graphique n'a pas de petite taille
    await user.press(screen.getByTestId('sizeSummaryBlockCardcount'));
    await user.press(screen.getByTestId('summaryBlockSizeMenusmall'));
    expect(screen.getByTestId('summaryCardPresetdetailed').props.accessibilityState.selected).toBe(false);

    await closeLayoutPage(user);
    expect((await storedLayout()).summary.sizes.count).toBe('small');
    // sans graphique : titre du bilan, sans choix de la donnée tracée
    expect(screen.getByTestId('summaryTitle')).toBeDefined();
    expect(screen.queryByTestId('summaryMetricButton')).toBeNull();
    expect(screen.queryByTestId('yearChartBar11')).toBeNull();
    const summary = screen.getByTestId('yearSummary');
    const totals = within(summary).queryAllByTestId(/^summary(Total|AcDc$)/).map(total => total.props.testID);
    expect(totals).toEqual(['summaryTotalEnergy', 'summaryTotalCount', 'summaryAcDc']);
    expect(within(summary).getByTestId('summaryAcDcBar')).toBeDefined();

    // modèle « Compact » : les trois totaux en tuiles, puis le graphique
    await openLayoutPage(user);
    await user.press(screen.getByTestId('summaryCardPresetcompact'));
    await waitFor(() => expect(screen.getByTestId('summaryCardPresetcompact').props.accessibilityState.selected).toBe(true));
    await closeLayoutPage(user);
    expect(screen.getByTestId('summaryMetricButton')).toBeDefined();
    expect(within(screen.getByTestId('yearSummary')).queryAllByTestId(/^summaryTotal/).map(total => total.props.testID))
        .toEqual(['summaryTotalCount', 'summaryTotalTime', 'summaryTotalEnergy']);
});

test('history layout: summary editor, blocks placed once measured, moved down and hidden from their settings', async () => {
    const user = await openHistory();
    await openLayoutPage(user);
    const grid = screen.getByTestId('summaryCardGrid');
    const layout = (width: number, height: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height } } });

    // tant que les blocs ne sont pas mesurés, la grille est cachée (pas de blocs empilés qui sautent à leur place)
    fireEvent(grid, 'layout', layout(320, 0));
    expect(StyleSheet.flatten(grid.props.style).opacity).toBe(0);
    // un événement de mise en page sur un texte du bloc remonte jusqu'à la mesure de son contenu
    fireEvent(screen.getByTestId('yearChart'), 'layout', layout(320, 180));
    ['summaryTotalCount', 'summaryTotalTime', 'summaryTotalEnergy'].forEach(testID => fireEvent(screen.getByTestId(testID), 'layout', layout(320, 40)));
    await waitFor(() => expect(StyleSheet.flatten(screen.getByTestId('summaryCardGrid').props.style).opacity).toBeUndefined());
    // chaque bloc est posé à sa place
    expect(StyleSheet.flatten(screen.getByTestId('summaryBlockCardenergy').props.style).position).toBe('absolute');

    // le dernier bloc ne descend pas ; le nombre de charges descend d'une place, puis est masqué
    await user.press(screen.getByTestId('pressSummaryBlockCardenergy'));
    expect((await screen.findByTestId('summaryBlockMoveDown')).props.accessibilityState?.disabled).toBe(true);
    await user.press(screen.getByTestId('summaryBlockSheetCloseButton'));
    await user.press(screen.getByTestId('pressSummaryBlockCardcount'));
    await user.press(await screen.findByTestId('summaryBlockMoveDown'));
    await waitFor(() => expect(editorBlocks('summaryBlock')).toEqual(['chart', 'time', 'count', 'energy']));
    await user.press(screen.getByTestId('summaryBlockHide'));
    await waitFor(() => expect(editorBlocks('summaryBlock')).toEqual(['chart', 'time', 'energy']));
});

test('history layout: with a tariff, the total cost and the average price of the kWh can be added', async () => {
    await AsyncStorage.setItem('electricityTariffs', JSON.stringify({
        currency: 'EUR',
        tariffs: [{ id: 'flat', validFrom: null, kind: 'flat', pricePerKwh: 0.2 }],
    }));
    const user = await openHistory();
    await openLayoutPage(user);
    await user.press(screen.getByTestId('addSummaryBlockButton'));
    await user.press(await screen.findByTestId('showSummaryBlockcost'));
    await user.press(await screen.findByTestId('showSummaryBlockkwhPrice'));
    await user.press(screen.getByTestId('addSummaryBlockSheetCloseButton'));
    await closeLayoutPage(user);
    expect(visibleOf((await storedLayout()).summary)).toEqual(['chart', 'count', 'time', 'energy', 'cost', 'kwhPrice']);

    const summary = screen.getByTestId('yearSummary');
    // au tarif unique, chaque kWh coûte 0,20 €
    expect(within(summary).getByTestId('summaryKwhPrice').props.children[0]).toBe(formatPrice(0.2, 'EUR'));
    expect(within(summary).getByTestId('summaryTotalCost')).toBeDefined();
});

test('history layout: month header and month view', async () => {
    const user = await openHistory();
    expect(screen.getAllByTestId('chargeIndexCount').length).toBeGreaterThan(0);
    await openLayoutPage(user);

    fireEvent(screen.getByTestId('layoutMonthCount'), 'valueChange', false);
    fireEvent(screen.getByTestId('layoutMonthSwitchenergy'), 'valueChange', false);
    fireEvent(screen.getByTestId('layoutMonthToggle'), 'valueChange', false);
    await closeLayoutPage(user);
    expect(await storedLayout()).toMatchObject({
        monthHeader: { hidden: ['energy'], showCount: false },
        monthContent: { showDays: true, showToggle: false },
    });
    expect(screen.queryByTestId('chargeIndexCount')).toBeNull();
    expect(screen.queryByTestId('chargeIndexEnergyRecovered')).toBeNull();
    expect(screen.getAllByTestId('chargeIndexTimeCharged').length).toBeGreaterThan(0);
    // pas de choix calendrier / liste, mais toujours la vue du mois (calendrier par défaut)
    expect(screen.queryByTestId('monthCalendarViewButton')).toBeNull();
    expect(screen.getAllByTestId('chargesListTitle').length).toBeGreaterThan(0);

    // aucune vue du mois : seulement les charges
    await openLayoutPage(user);
    await user.press(screen.getByTestId('layoutMonthViewnone'));
    // plus de réglage du sélecteur
    await waitFor(() => expect(screen.queryByTestId('layoutMonthToggle')).toBeNull());
    await closeLayoutPage(user);
    expect(screen.queryByTestId('chargesListTitle')).toBeNull();
    expect(screen.getAllByTestId('ChargeCard').length).toBeGreaterThan(0);

    // vue liste ; la durée remonte avant l'énergie (action du lecteur d'écran), puis l'en-tête revient à sa disposition par défaut
    await openLayoutPage(user);
    await user.press(screen.getByTestId('layoutMonthViewlist'));
    // l'aperçu montre déjà la vue choisie, l'historique (dessous) pas encore
    await waitFor(() => expect(screen.getAllByTestId('monthBars', { includeHiddenElements: true })).toHaveLength(1));
    fireEvent(screen.getByTestId('layoutMonthHandletime'), 'accessibilityAction', { nativeEvent: { actionName: 'moveUp' } });
    await closeLayoutPage(user);
    expect((await storedLayout()).monthHeader.order.slice(0, 2)).toEqual(['time', 'energy']);
    expect((await storedLayout()).monthContent.showDays).toBe(true);
    await openLayoutPage(user);
    await user.press(screen.getByTestId('layoutMonthReset'));
    await closeLayoutPage(user);
    expect((await storedLayout()).monthHeader).toEqual({ order: ['energy', 'time', 'cost'], hidden: [], showCount: true });
    expect(screen.getAllByTestId('monthBars').length).toBeGreaterThan(0);
});

test('history layout: charge card editor, block settings, hidden blocks and presets', async () => {
    const user = await openHistory();
    await openLayoutPage(user);

    // « – » : l'énergie est masquée
    await user.press(screen.getByTestId('hideChargeBlockCardenergy'));
    await waitFor(() => expect(screen.queryByTestId('chargeBlockCardenergy')).toBeNull());

    // réglages d'un bloc : la puissance en grand, puis une place plus haut (avant le % gagné)
    await user.press(screen.getByTestId('pressChargeBlockCardpower'));
    await user.press(await screen.findByTestId('chargeBlockSizelarge'));
    await user.press(screen.getByTestId('chargeBlockMoveUp'));
    await user.press(screen.getByTestId('chargeBlockSheetCloseButton'));

    // la jauge passe en barre : elle devient un bloc de la grille
    await user.press(screen.getByTestId('chargeCardEditorRing'));
    await user.press(await screen.findByTestId('chargeGaugeStylebar'));
    await waitFor(() => expect(screen.getByTestId('chargeBlockCardgauge')).toBeDefined());
    await user.press(screen.getByTestId('chargeBlockSheetCloseButton'));
    expect(screen.getByTestId('chargeCardPresetdetailed').props.accessibilityState.selected).toBe(false);

    await closeLayoutPage(user);
    expect((await storedLayout()).charge.sizes.power).toBe('large');
    expect(screen.queryAllByTestId('kwhChargedText')).toHaveLength(0);
    expect(screen.queryAllByTestId('chargeLevelRing')).toHaveLength(0);
    expect(screen.getAllByTestId('chargeLevelBar').length).toBeGreaterThan(0);
    // la puissance, en grand, coupe la ligne des stats : durée | puissance | % gagné
    const card = screen.getAllByTestId('ChargeCard')[0];
    const statsRows = within(card).getAllByTestId('chargeStats');
    expect(statsRows.map(row => within(row).queryAllByTestId(/^chargeStat(?!s$)/).map(stat => stat.props.testID)))
        .toEqual([['chargeStatlength'], ['chargeStatlevelDelta']]);
    expect(within(card).getByTestId('averagePowerText')).toBeDefined();

    // « Ajouter un bloc » : l'énergie revient à sa place
    await openLayoutPage(user);
    await user.press(screen.getByTestId('addChargeBlockButton'));
    await user.press(await screen.findByTestId('showChargeBlockenergy'));
    await waitFor(() => expect(screen.getByTestId('chargeBlockCardenergy')).toBeDefined());

    // modèle « Minimal » : la date, l'énergie et le prix, sans jauge
    await user.press(screen.getByTestId('chargeCardPresetminimal'));
    await waitFor(() => expect(screen.getByTestId('chargeCardPresetminimal').props.accessibilityState.selected).toBe(true));
    await closeLayoutPage(user);
    expect(screen.queryAllByTestId('chargeLevelRing')).toHaveLength(0);
    expect(screen.queryAllByTestId('chargeLevelBar')).toHaveLength(0);
    expect(screen.queryAllByTestId('endPercentage')).toHaveLength(0);
    expect(screen.getAllByTestId('kwhChargedText').length).toBeGreaterThan(0);

    // « Détaillé » : la carte d'origine
    await openLayoutPage(user);
    await user.press(screen.getByTestId('chargeCardPresetdetailed'));
    await waitFor(() => expect(screen.getByTestId('chargeCardPresetdetailed').props.accessibilityState.selected).toBe(true));
    await closeLayoutPage(user);
    expect(firstCardStats()).toEqual(['chargeStatlength', 'chargeStatenergy', 'chargeStatlevelDelta', 'chargeStatpower']);
    expect(screen.getAllByTestId('chargeLevelRing').length).toBeGreaterThan(0);
});

test('history layout: size button and its menu (tap or long press)', async () => {
    const user = await openHistory();
    await openLayoutPage(user);

    // un appui : le menu propose les tailles de l'énergie, la petite cochée
    await user.press(screen.getByTestId('sizeChargeBlockCardenergy'));
    expect(screen.getByTestId('chargeBlockSizeMenusmall').props.accessibilityState.selected).toBe(true);
    expect(screen.getByTestId('chargeBlockSizeMenularge')).toBeDefined();
    await user.press(screen.getByTestId('chargeBlockSizeMenumedium'));
    // la période n'a qu'une taille : pas de bouton
    expect(screen.queryByTestId('sizeChargeBlockCardperiod')).toBeNull();

    // tenu comme pour tirer une poignée : le menu s'ouvre aussi ; toucher ailleurs le ferme sans rien changer
    await user.longPress(screen.getByTestId('sizeChargeBlockCardenergy'));
    expect(screen.getByTestId('chargeBlockSizeMenumedium').props.accessibilityState.selected).toBe(true);
    await user.press(screen.getByTestId('chargeBlockSizeMenuBackdrop'));

    // l'anneau agrandi devient la barre, et la barre réduite redevient l'anneau
    await user.press(screen.getByTestId('sizeChargeCardEditorRing'));
    await user.press(screen.getByTestId('chargeBlockSizeMenularge'));
    await waitFor(() => expect(screen.getByTestId('chargeBlockCardgauge')).toBeDefined());
    expect(screen.queryByTestId('chargeCardEditorRing')).toBeNull();
    await closeLayoutPage(user);
    expect((await storedLayout()).charge).toMatchObject({ gauge: 'bar', sizes: { energy: 'medium' } });
    await openLayoutPage(user);
    await user.press(screen.getByTestId('sizeChargeBlockCardgauge'));
    await user.press(screen.getByTestId('chargeBlockSizeMenuring'));
    await waitFor(() => expect(screen.getByTestId('chargeCardEditorRing')).toBeDefined());
    await closeLayoutPage(user);
    expect((await storedLayout()).charge.gauge).toBe('ring');
});

test('history layout: the text size buttons scale the texts and icons of the cards', async () => {
    const user = await openHistory();
    const periodSize = () => StyleSheet.flatten(screen.getAllByTestId('chargePeriod')[0].props.style).fontSize;
    const baseSize = periodSize();
    await openLayoutPage(user);

    // un cran plus petit : c'est la plus petite taille, le bouton se désactive
    await user.press(screen.getByTestId('layoutTextSmaller'));
    expect(screen.getByTestId('layoutTextSmaller').props.accessibilityState?.disabled).toBe(true);

    await user.press(screen.getByTestId('layoutTextBigger'));
    await user.press(screen.getByTestId('layoutTextBigger'));
    await closeLayoutPage(user);
    expect((await storedLayout()).textScale).toBe(1.15);
    expect(periodSize()).toBeCloseTo(baseSize * 1.15);
});

test('history layout: the saved layout is applied at the next opening', async () => {
    await AsyncStorage.setItem('chargesHistoryLayout', JSON.stringify({ showSummary: false, charge: { order: ['period'], hidden: ['levels'] } }));
    mockGetBatteryStatus.mockResolvedValueOnce({ hasError: false, apiData: mockJSONBatteryStatus });
    mockGetChargesHistory.mockResolvedValueOnce({ hasError: false, apiData: mockJSONChargesHistory });
    const user = userEvent.setup();
    render(<App />);
    await user.press(await screen.findByTestId('ChargesCard'));
    await screen.findByTestId('ChargesView');
    await screen.findAllByTestId('ChargeCard');

    await waitFor(() => expect(screen.queryByTestId('yearSummary')).toBeNull());
    expect(screen.queryAllByTestId('endPercentage')).toHaveLength(0);
    expect(screen.getAllByTestId('chargePeriod').length).toBeGreaterThan(0);
});

test('history layout: leaving with unsaved changes asks what to do with them', async () => {
    const user = await openHistory();
    await openLayoutPage(user);
    const back = () => user.press(screen.getByTestId('chargesHistoryLayoutBackButton'));
    const isClosed = () => waitFor(() => expect(screen.queryByTestId('chargesHistoryLayoutView')).toBeNull());
    const pressAlertButton = (index: number) => act(async () => jest.mocked(Alert.alert).mock.lastCall?.[2]?.[index].onPress?.());
    const alertCount = jest.mocked(Alert.alert).mock.calls.length;

    // un changement annulé à la main n'en est plus un : le retour quitte sans rien demander
    fireEvent(screen.getByTestId('layoutShowSummary'), 'valueChange', false);
    fireEvent(screen.getByTestId('layoutShowSummary'), 'valueChange', true);
    await back();
    await isClosed();
    expect(Alert.alert).toHaveBeenCalledTimes(alertCount);

    // « Quitter sans enregistrer » : l'historique ne change pas
    await openLayoutPage(user);
    fireEvent(screen.getByTestId('layoutShowSummary'), 'valueChange', false);
    await back();
    expect(Alert.alert).toHaveBeenCalledTimes(alertCount + 1);
    expect(screen.getByTestId('chargesHistoryLayoutView')).toBeDefined();
    await pressAlertButton(1);
    await isClosed();
    expect(await storedLayout()).toBeNull();
    expect(screen.getByTestId('yearSummary')).toBeDefined();

    // « Enregistrer »
    await openLayoutPage(user);
    fireEvent(screen.getByTestId('layoutShowSummary'), 'valueChange', false);
    await back();
    await pressAlertButton(2);
    await isClosed();
    expect((await storedLayout()).showSummary).toBe(false);
    expect(screen.queryByTestId('yearSummary')).toBeNull();
});
