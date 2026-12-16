import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import LanguageHandler from "../../../src/lib/model/localization/languageHandler";
import AppPreferences from "../../../src/lib/appPreferences/model/appPreferences";
import MainContext, { MainContextType } from "../../../src/lib/Contexts/MainContext";
import { SummaryBlocks } from "../../../src/packages/kelec-charge-history/views/summary/SummaryBlocks";
import ChargeCostsContext from "../../../src/packages/kelec-charge-history/controllers/ChargeCostsContext";
import ChargesLayoutContext from "../../../src/packages/kelec-charge-history/controllers/ChargesLayoutContext";
import { ChargeCosts } from "../../../src/packages/kelec-charge-history/models/ChargeCosts";
import { BlockSize, SummaryItemId, defaultChargesHistoryLayout } from "../../../src/packages/kelec-charge-history/models/ChargesHistoryLayout";
import { ChargesSummaryStats } from "../../../src/packages/kelec-charge-history/services/chargesSummaryStats";
import { setupThemes } from '../../../__mocks__/theme-mock-helper';

const mockUseTheme = jest.fn();
jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useTheme: () => mockUseTheme(),
}));

const mockUseColorScheme = jest.fn();
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
    __esModule: true,
    default: () => mockUseColorScheme(),
}));

const themes = setupThemes(mockUseColorScheme);
beforeEach(() => {
    mockUseTheme.mockReturnValue(themes.getLight());
});

const mainContext = { languageHandler: new LanguageHandler(), appPreferences: new AppPreferences() } as MainContextType;
const costs = { format: (amount: number) => `${amount.toFixed(2)} €` } as ChargeCosts;

const STATS = ['count', 'time', 'energy', 'cost', 'kwhPrice', 'acDc', 'averageEnergy', 'averageTime', 'averagePower', 'averageLevelDelta'] as const;

/** Une période sans moyenne (aucune charge comptée) : chaque bloc a un tiret. */
const emptyStats: ChargesSummaryStats = {
    cost: null,
    kwhPrice: null,
    acDc: { ac: 0, dc: 0 },
    averageEnergy: null,
    averageMinutes: null,
    averagePower: null,
    averageLevelDelta: null,
};

const filledStats: ChargesSummaryStats = {
    cost: { total: 42, missing: 2 },
    kwhPrice: { average: 0.25, min: 0.2, max: 0.4 },
    acDc: { ac: 3, dc: 1 },
    averageEnergy: 20.5,
    averageMinutes: 95,
    averagePower: 7.4,
    averageLevelDelta: -3,
};

const renderBlocks = (stats: ChargesSummaryStats, size: BlockSize, options: { costs?: ChargeCosts | null; textScale?: number } = {}) => {
    const controller = { summary: { totalCount: 4, totalMinutes: 380, totalEnergy: 82 }, stats } as never;
    const blocks = STATS.map(id => ({ id: id as SummaryItemId, size }));
    return render(
        <MainContext.Provider value={mainContext}>
            <ChargeCostsContext.Provider value={options.costs === undefined ? costs : options.costs}>
                <ChargesLayoutContext.Provider value={{ ...defaultChargesHistoryLayout(), textScale: options.textScale ?? 1 }}>
                    <SummaryBlocks controller={controller} blocks={blocks} onPressBar={() => undefined} />
                </ChargesLayoutContext.Provider>
            </ChargeCostsContext.Provider>
        </MainContext.Provider>,
    );
};

const textOf = (testID: string) => {
    const children = screen.getByTestId(testID).props.children;
    return (Array.isArray(children) ? children : [children])
        .map((child: unknown) => typeof child === 'object' && child !== null ? (child as { props: { children: string } }).props.children : String(child))
        .join('');
};
const fontSizeOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style).fontSize;

test('summary blocks: a period without the value shows a dash', () => {
    renderBlocks(emptyStats, 'large');
    ['summaryTotalCost', 'summaryKwhPrice', 'summaryAcDc', 'summaryAverageEnergy', 'summaryAverageTime', 'summaryAveragePower', 'summaryAverageLevelDelta']
        .forEach(testID => expect(textOf(testID)).toBe('–'));
    expect(screen.queryByTestId('summaryAcDcBar')).toBeNull();
});

test('summary blocks: values, their details and the AC / DC bar, at every size', () => {
    (['large', 'medium', 'small'] as const).forEach(size => {
        renderBlocks(filledStats, size).unmount();
    });
    renderBlocks(filledStats, 'medium');
    expect(textOf('summaryTotalCount')).toBe('4');
    expect(textOf('summaryTotalTime')).toBe('6h 20min');
    expect(textOf('summaryTotalCost')).toBe('42.00 €');
    expect(textOf('summaryKwhPrice')).toBe('0.25 €/kWh');
    expect(textOf('summaryAcDc')).toBe('75 % AC');
    expect(textOf('summaryAverageTime')).toBe('1h 35min');
    expect(textOf('summaryAverageLevelDelta')).toBe('-3 %');
    // charges sans prix, prix extrêmes : sous la valeur (la répartition AC / DC a sa barre)
    expect(screen.getByText('0.20 € – 0.40 €')).toBeDefined();
    expect(screen.getByTestId('summaryAcDcBar')).toBeDefined();
});

test('summary blocks: no cost blocks without tariffs nor prices', () => {
    renderBlocks(filledStats, 'large', { costs: null });
    expect(screen.queryByTestId('summaryTotalCost')).toBeNull();
    expect(screen.queryByTestId('summaryKwhPrice')).toBeNull();
    expect(screen.getByTestId('summaryTotalCount')).toBeDefined();
});

test('summary blocks: the cards text size scales the values', () => {
    renderBlocks(filledStats, 'small');
    const base = fontSizeOf('summaryTotalCount');
    screen.unmount();
    renderBlocks(filledStats, 'small', { textScale: 1.3 });
    expect(fontSizeOf('summaryTotalCount')).toBeCloseTo(base * 1.3);
});
