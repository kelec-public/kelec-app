import RenaultApiHandler from "../../../src/lib/clients/apiHandlers/renaultApiHandler";
import CarType from "../../../src/lib/clients/cars/carTypes/carType";

const carType = (model: string, chargingLimit: number) => new CarType({
    brand: { name: 'RENAULT', display_name: 'Renault' },
    model: { name: model, display_name: model, engine_type: '' },
    battery: { size: 60, max_ac_power: 7, max_dc_power: -1 },
    chargingLimit,
});

test("sans limite lue dans la voiture : celle saisie (modèle compatible) ou 100", () => {
    const handler = new RenaultApiHandler();
    expect(handler.getChargingLimit(carType('megane_e_tech', 80))).toBe(80);
    expect(handler.shouldDisplayChargingLimit(carType('megane_e_tech', 80))).toBe(true);
    expect(handler.getChargingLimit(carType('zoe_e_tech', 80))).toBe(100);
    expect(handler.shouldDisplayChargingLimit(carType('zoe_e_tech', 80))).toBe(false);
});

test("limite lue dans la voiture : prioritaire, même pour un modèle hors liste", () => {
    const handler = new RenaultApiHandler();
    handler.setCarChargingLimit(60);
    expect(handler.getChargingLimit(carType('megane_e_tech', 80))).toBe(60);
    expect(handler.getChargingLimit(carType('zoe_e_tech', 80))).toBe(60);
    expect(handler.shouldDisplayChargingLimit(carType('zoe_e_tech', 80))).toBe(true);

    handler.setCarChargingLimit(null);
    expect(handler.getChargingLimit(carType('megane_e_tech', 80))).toBe(80);
});
