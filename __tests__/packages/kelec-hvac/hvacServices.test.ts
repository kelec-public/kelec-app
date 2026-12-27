import AsyncStorage from "@react-native-async-storage/async-storage";
import HvacStatus from "../../../src/packages/kelec-hvac/models/HvacStatus";
import { getHvacCountdown } from "../../../src/packages/kelec-hvac/models/HvacCycle";
import { LastHvacLaunch } from "../../../src/packages/kelec-hvac/services/lastHvacLaunch";
import { getTemperatureLabel, stepTemperature } from "../../../src/packages/kelec-hvac/models/Temperature";
import { TemperaturePreferences } from "../../../src/packages/kelec-hvac/services/temperaturePreferences";
import { RenaultHvacSource } from "../../../src/packages/kelec-hvac/services/sources/renaultHvacSource";
import { HyundaiHvacSource } from "../../../src/packages/kelec-hvac/services/sources/hyundaiHvacSource";
import { DemoHvacSource } from "../../../src/packages/kelec-hvac/services/sources/demoHvacSource";
import Account, { CarMaker } from "../../../src/lib/clients/accounts/account";
import { HvacStopAction } from "../../../src/lib/clients/carMakers/renaultEnums";

beforeEach(async () => {
    await AsyncStorage.clear();
});

describe('Dernier lancement de la climatisation', () => {
    const sentAt = Date.parse('2026-12-27T08:12:00+01:00');

    test('conserve une heure par voiture et ignore les données invalides', async () => {
        await LastHvacLaunch.save('VIN1', sentAt);
        expect(await LastHvacLaunch.get('VIN2')).toBeNull();
        await AsyncStorage.setItem('VIN2/lastHvacLaunchAt', 'invalide');
        expect(await LastHvacLaunch.get('VIN2')).toBeNull();
        expect(await LastHvacLaunch.get('VIN1')).toBe(sentAt);
    });

    test('affiche la dernière minute entière puis masque le temps à expiration', () => {
        expect(getHvacCountdown(sentAt, sentAt - 1)).toBeNull();
        expect(getHvacCountdown(sentAt, sentAt)).toEqual({ minutes: 10, nextUpdateMs: 60_000 });
        expect(getHvacCountdown(sentAt, sentAt + 599_999)).toEqual({ minutes: 1, nextUpdateMs: 1 });
        expect(getHvacCountdown(sentAt, sentAt + 600_000)).toBeNull();
    });
});

describe('Temperature', () => {
    test('libellés LOW / HIGH aux bornes', () => {
        expect(getTemperatureLabel(17)).toBe('LOW');
        expect(getTemperatureLabel(21)).toBe('21');
        expect(getTemperatureLabel(27)).toBe('HIGH');
    });

    test('stepTemperature reste dans la plage', () => {
        expect(stepTemperature(21, 1)).toBe(22);
        expect(stepTemperature(17, -1)).toBe(17);
        expect(stepTemperature(27, 1)).toBe(27);
    });
});

describe('HvacStatus', () => {
    test('isBelowMinimumSoc', () => {
        expect(new HvacStatus(false, 30).isBelowMinimumSoc(25)).toBe(true);
        expect(new HvacStatus(false, 30).isBelowMinimumSoc(80)).toBe(false);
        expect(HvacStatus.unknown().isBelowMinimumSoc(100)).toBe(true); // minimum inconnu
    });
});

describe('TemperaturePreferences', () => {
    test('21°C par défaut, puis la dernière valeur enregistrée', async () => {
        expect(await TemperaturePreferences.get('VIN')).toBe(21);

        await TemperaturePreferences.set('VIN', 22);
        expect(await AsyncStorage.getItem('VIN/savedTemperature')).toBe('22');
        expect(await TemperaturePreferences.get('VIN')).toBe(22);
    });

    test('ignore une valeur hors de la plage proposée', async () => {
        await AsyncStorage.setItem('VIN/savedTemperature', '35');
        expect(await TemperaturePreferences.get('VIN')).toBe(21);
    });
});

describe('RenaultHvacSource', () => {
    const account = new Account('email', 'password', CarMaker.RENAULT);

    test('met en cache le statut récupéré et le relit', async () => {
        account.fetchHVACStatus = jest.fn().mockResolvedValue({
            hasError: false,
            apiData: { hvacStatus: 'on', socThreshold: 20 },
        });
        const source = new RenaultHvacSource(account, 'VIN');

        expect(await source.loadCachedStatus()).toBeNull();
        expect(await source.syncStatus()).toEqual(new HvacStatus(true, 20));
        expect(await source.loadCachedStatus()).toEqual(new HvacStatus(true, 20));
    });

    test('renvoie null et ne touche pas au cache en cas d\'erreur', async () => {
        account.fetchHVACStatus = jest.fn().mockResolvedValue({ hasError: true });
        const source = new RenaultHvacSource(account, 'VIN');

        expect(await source.syncStatus()).toBeNull();
        expect(await source.loadCachedStatus()).toBeNull();
    });

    test('arrêt : envoie toujours « stop » puis « cancel »', async () => {
        account.stopHVAC = jest.fn().mockResolvedValue(true);
        const source = new RenaultHvacSource(account, 'VIN');

        expect(source.canStop).toBe(true);
        expect(await source.stop()).toBe(true);
        expect(jest.mocked(account.stopHVAC).mock.calls).toEqual([
            ['VIN', HvacStopAction.STOP],
            ['VIN', HvacStopAction.CANCEL],
        ]);
    });

    test.each([
        [true, false],
        [false, true],
    ])('arrêt : true si une seule action est acceptée (stop %s, cancel %s)', async (stop, cancel) => {
        account.stopHVAC = jest.fn().mockResolvedValueOnce(stop).mockResolvedValueOnce(cancel);
        const source = new RenaultHvacSource(account, 'VIN');

        expect(await source.stop()).toBe(true);
        expect(account.stopHVAC).toHaveBeenCalledTimes(2);
    });

    test('arrêt : false si les deux actions sont refusées', async () => {
        account.stopHVAC = jest.fn().mockResolvedValue(false);
        const source = new RenaultHvacSource(account, 'VIN');

        expect(await source.stop()).toBe(false);
        expect(account.stopHVAC).toHaveBeenCalledTimes(2);
    });
});

describe('HyundaiHvacSource', () => {
    const source = new HyundaiHvacSource(new Account('email', 'password', CarMaker.HYUNDAI), 'VIN');
    const storeCarStatus = (airCtrlOn: boolean) => AsyncStorage.setItem('VIN/batteryStatus', JSON.stringify({
        hasError: false,
        apiData: { vehicleStatus: { airCtrlOn } },
    }));

    test('null tant que le statut de la voiture n\'a pas été enregistré', async () => {
        expect(await source.syncStatus()).toBeNull();
    });

    test('lit airCtrlOn dans le statut de la voiture, sans SOC minimum', async () => {
        await storeCarStatus(true);
        expect(await source.syncStatus()).toEqual(new HvacStatus(true, null));

        await storeCarStatus(false);
        expect(await source.loadCachedStatus()).toEqual(new HvacStatus(false, null));
    });

    test('pas d\'arrêt à distance', async () => {
        expect(source.canStop).toBe(false);
        expect(await source.stop()).toBe(false);
    });
});

describe('DemoHvacSource', () => {
    const source = new DemoHvacSource(new Account('email', 'password', CarMaker.DEMO));

    test('SOC minimum de 10 %, sans statut distant actif', async () => {
        expect(await source.loadCachedStatus()).toEqual(new HvacStatus(false, 10));
        expect(await source.syncStatus()).toEqual(new HvacStatus(false, 10));
    });

    test('accepte la commande d’arrêt simulée', async () => {
        expect(source.canStop).toBe(true);
        expect(await source.stop()).toBe(true);
    });
});
