import AsyncStorage from "@react-native-async-storage/async-storage";
import App from "../../../App";
import RenaultCar from "../../../src/lib/clients/cars/renaultCar";
import Account, { CarMaker } from "../../../src/lib/clients/accounts/account";
import { render, waitFor, screen, userEvent, fireEvent, within } from "@testing-library/react-native";
import UserAccount from "../../../src/lib/clients/accounts/userAccount";
import { Alert } from "react-native";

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

const closeLayoutPage = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.press(screen.getByTestId('chargesHistoryLayoutBackButton'));
    await waitFor(() => expect(screen.queryByTestId('chargesHistoryLayoutView')).toBeNull());
};

const storedLayout = async () => JSON.parse(await AsyncStorage.getItem('chargesHistoryLayout') ?? 'null');

const moveUp = (handleTestID: string) =>
    fireEvent(screen.getByTestId(handleTestID), 'accessibilityAction', { nativeEvent: { actionName: 'moveUp' } });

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
    await waitFor(async () => expect(await storedLayout()).toMatchObject({ showSummary: false, groupByMonth: false }));

    await closeLayoutPage(user);
    expect(screen.queryByTestId('yearSummary')).toBeNull();
    // toutes les charges à la suite, sans en-tête de mois (novembre compris, qui était replié)
    expect(screen.queryByTestId('chargeIndexTitle')).toBeNull();
    expect(screen.getAllByTestId('ChargeCard')).toHaveLength(3);
});

test('history layout: summary items can be hidden and reordered', async () => {
    const user = await openHistory();
    await openLayoutPage(user);

    fireEvent(screen.getByTestId('layoutSummarySwitchchart'), 'valueChange', false);
    fireEvent(screen.getByTestId('layoutSummarySwitchtime'), 'valueChange', false);
    // l'énergie passe au-dessus du nombre de charges
    moveUp('layoutSummaryHandleenergy');
    await waitFor(async () => expect((await storedLayout())?.summary).toEqual({ order: ['chart', 'count', 'energy', 'time'], hidden: ['chart', 'time'] }));
    moveUp('layoutSummaryHandleenergy');
    await waitFor(async () => expect((await storedLayout())?.summary.order).toEqual(['chart', 'energy', 'count', 'time']));
    expect(screen.getByTestId('layoutSummaryReset')).toBeDefined();

    await closeLayoutPage(user);
    // sans graphique : titre du bilan, sans choix de la donnée tracée
    expect(screen.getByTestId('summaryTitle')).toBeDefined();
    expect(screen.queryByTestId('summaryMetricButton')).toBeNull();
    expect(screen.queryByTestId('yearChartBar11')).toBeNull();
    expect(screen.queryByTestId('summaryTotalTime')).toBeNull();
    const summary = screen.getByTestId('yearSummary');
    const totals = within(summary).queryAllByTestId(/^summaryTotal/).map(total => total.props.testID);
    expect(totals).toEqual(['summaryTotalEnergy', 'summaryTotalCount']);
});

test('history layout: month header and month view', async () => {
    const user = await openHistory();
    expect(screen.getAllByTestId('chargeIndexCount').length).toBeGreaterThan(0);
    await openLayoutPage(user);

    fireEvent(screen.getByTestId('layoutMonthCount'), 'valueChange', false);
    fireEvent(screen.getByTestId('layoutMonthSwitchenergy'), 'valueChange', false);
    fireEvent(screen.getByTestId('layoutMonthToggle'), 'valueChange', false);
    await waitFor(async () => expect(await storedLayout()).toMatchObject({
        monthHeader: { hidden: ['energy'], showCount: false },
        monthContent: { showDays: true, showToggle: false },
    }));

    await closeLayoutPage(user);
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
    await waitFor(async () => expect((await storedLayout())?.charge.sizes.power).toBe('large'));
    await user.press(screen.getByTestId('chargeBlockSheetCloseButton'));

    // la jauge passe en barre : elle devient un bloc de la grille
    await user.press(screen.getByTestId('chargeCardEditorRing'));
    await user.press(await screen.findByTestId('chargeGaugeStylebar'));
    await waitFor(() => expect(screen.getByTestId('chargeBlockCardgauge')).toBeDefined());
    await user.press(screen.getByTestId('chargeBlockSheetCloseButton'));
    expect(screen.getByTestId('chargeCardPresetdetailed').props.accessibilityState.selected).toBe(false);

    await closeLayoutPage(user);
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
    await waitFor(async () => expect((await storedLayout())?.charge.sizes.energy).toBe('medium'));
    // la période n'a qu'une taille : pas de bouton
    expect(screen.queryByTestId('sizeChargeBlockCardperiod')).toBeNull();

    // tenu comme pour tirer une poignée : le menu s'ouvre aussi ; toucher ailleurs le ferme sans rien changer
    await user.longPress(screen.getByTestId('sizeChargeBlockCardenergy'));
    expect(screen.getByTestId('chargeBlockSizeMenumedium').props.accessibilityState.selected).toBe(true);
    await user.press(screen.getByTestId('chargeBlockSizeMenuBackdrop'));
    expect((await storedLayout())?.charge.sizes.energy).toBe('medium');

    // l'anneau agrandi devient la barre, et la barre réduite redevient l'anneau
    await user.press(screen.getByTestId('sizeChargeCardEditorRing'));
    await user.press(screen.getByTestId('chargeBlockSizeMenularge'));
    await waitFor(() => expect(screen.getByTestId('chargeBlockCardgauge')).toBeDefined());
    expect(screen.queryByTestId('chargeCardEditorRing')).toBeNull();
    expect((await storedLayout())?.charge.gauge).toBe('bar');
    await user.press(screen.getByTestId('sizeChargeBlockCardgauge'));
    await user.press(screen.getByTestId('chargeBlockSizeMenuring'));
    await waitFor(() => expect(screen.getByTestId('chargeCardEditorRing')).toBeDefined());
    expect((await storedLayout())?.charge.gauge).toBe('ring');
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
