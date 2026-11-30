import AsyncStorage from "@react-native-async-storage/async-storage";
import Account, { CarMaker } from "../../../src/lib/clients/accounts/account";
import DemoAccount from "../../../src/lib/clients/accounts/demoAccount";
import RenaultAccount from "../../../src/lib/clients/accounts/renaultAccount";
import { DEMO_VINS, DemoChargePause } from "../../../src/lib/clients/accounts/demoCars";
import { ChargePauseResumeAction } from "../../../src/lib/clients/carMakers/renaultEnums";
import CarModel from "../../../src/lib/clients/cars/carModel";
import { CarModelCodeRepository } from "../../../src/packages/kelec-garage";
import { availableChargeAction, ChargeState } from "../../../src/packages/kelec-charge-control/models/chargeControlAction";
import { createChargeControlSource } from "../../../src/packages/kelec-charge-control/services/createChargeControlSource";

const state = (overrides: Partial<ChargeState> = {}): ChargeState => ({
    isPlugged: true,
    isCharging: false,
    isV2GOrV2L: false,
    batteryLevel: 50,
    ...overrides,
});

const renault = (vin: string, carMaker = CarMaker.DACIA) =>
    new RenaultAccount('a@b.fr', 'password', 'kamereon', new CarModel(vin, 'SPRING', '', carMaker));

const demo = (vin: string) =>
    new DemoAccount('demo', 'demo', CarMaker.DEMO, new CarModel(vin, 'Demo car', '', CarMaker.DEMO));

beforeEach(async () => {
    await AsyncStorage.clear();
    DemoChargePause.reset();
});

describe('availableChargeAction', () => {
    test('en charge : pause', () => {
        expect(availableChargeAction(state({ isCharging: true }))).toBe(ChargePauseResumeAction.PAUSE);
    });

    test('branchée sans charger : reprise', () => {
        expect(availableChargeAction(state())).toBe(ChargePauseResumeAction.RESUME);
    });

    test('débranchée : rien', () => {
        expect(availableChargeAction(state({ isPlugged: false }))).toBeNull();
        expect(availableChargeAction(state({ isPlugged: false, isCharging: true }))).toBeNull();
    });

    test('V2G / V2L : rien', () => {
        expect(availableChargeAction(state({ isCharging: true, isV2GOrV2L: true }))).toBeNull();
    });

    test('batterie pleine sans charger : rien', () => {
        expect(availableChargeAction(state({ batteryLevel: 100 }))).toBeNull();
    });
});

describe('createChargeControlSource', () => {
    test('Spring 1re génération (XBG1VE) : source Renault qui appelle pause-resume', async () => {
        const account = renault('VIN1');
        await CarModelCodeRepository.save('VIN1', 'XBG1VE');
        const spy = jest.spyOn(account, 'pauseResumeCharge').mockResolvedValue(true);

        const source = await createChargeControlSource(account);

        expect(source).not.toBeNull();
        expect(await source?.send(ChargePauseResumeAction.PAUSE)).toBe(true);
        expect(spy).toHaveBeenCalledWith('VIN1', ChargePauseResumeAction.PAUSE);
    });

    test('Spring MY25 (XBG2VE), autre modèle ou code inconnu : pas de source', async () => {
        await CarModelCodeRepository.save('VIN2', 'XBG2VE');
        await CarModelCodeRepository.save('VIN3', 'R5E1VE');

        expect(await createChargeControlSource(renault('VIN2'))).toBeNull();
        expect(await createChargeControlSource(renault('VIN3', CarMaker.RENAULT))).toBeNull();
        expect(await createChargeControlSource(renault('VIN4'))).toBeNull();
    });

    test('Hyundai : pas de source', async () => {
        const account = new Account('a@b.fr', 'p', CarMaker.HYUNDAI, new CarModel('KMH', 'Kona', '', CarMaker.HYUNDAI));
        expect(await createChargeControlSource(account)).toBeNull();
    });

    test('démo : seulement la voiture classique, pause simulée en mémoire', async () => {
        expect(await createChargeControlSource(demo(DEMO_VINS.v2g))).toBeNull();
        expect(await createChargeControlSource(demo(DEMO_VINS.hybrid))).toBeNull();

        const source = await createChargeControlSource(demo(DEMO_VINS.classic));
        expect(source).not.toBeNull();

        expect(await source?.send(ChargePauseResumeAction.PAUSE)).toBe(true);
        expect(DemoChargePause.isPaused(DEMO_VINS.classic)).toBe(true);

        expect(await source?.send(ChargePauseResumeAction.RESUME)).toBe(true);
        expect(DemoChargePause.isPaused(DEMO_VINS.classic)).toBe(false);
    });
});
