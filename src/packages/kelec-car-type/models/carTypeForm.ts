import { CarMaker } from "../../../lib/clients/accounts/account";
import CarType, { AUTHORISED_MODELS, CarAvailableModels, LeasingData } from "../../../lib/clients/cars/carTypes/carType";
import { BatteryApi, BrandApi, ModelApi } from "../../../lib/clients/kelec-api/kelecApiHandler";
import { DropDownData } from "../../../screen/Common/DropDown";

/** Saisie du formulaire « modèle de la voiture ». */
export type CarTypeForm = {
    brand: DropDownData | null;
    model: DropDownData | null;
    battery: DropDownData | null;
    chargingLimit: number;
    /** undefined : pas de leasing. */
    leasing: LeasingData | undefined;
    supportsV2G: boolean;
};

export const EMPTY_CAR_TYPE_FORM: CarTypeForm = {
    brand: null,
    model: null,
    battery: null,
    chargingLimit: 100,
    leasing: undefined,
    supportsV2G: false,
};

/* ------------------------- options des menus déroulants ------------------------- */

export const formatBatteryLabel = (battery: BatteryApi): string => {
    let label = `${battery.size} kWh / AC ${battery.max_ac_power} kW`;
    if (battery.max_dc_power > 0) {
        label += ` / DC ${battery.max_dc_power} kW`;
    }
    return label;
};

export const brandOption = (brand: BrandApi): DropDownData => ({
    testID: brand.name + 'TestId',
    label: brand.display_name,
    value: brand.name,
    apiData: brand,
});

export const modelOption = (model: ModelApi): DropDownData => ({
    testID: model.name + 'TestId',
    label: model.display_name,
    value: model.name,
    additionalProp: model.engine_type,
    apiData: model,
});

export const batteryOption = (battery: BatteryApi, index: number): DropDownData => ({
    testID: `${battery.size}-${battery.max_ac_power}-${battery.max_dc_power}-TestId`,
    label: formatBatteryLabel(battery),
    value: index,
    apiData: battery,
});

/* ----------------------------------- règles ----------------------------------- */

/** Marque, modèle et batterie obligatoires ; si leasing, ses dates et son kilométrage aussi. */
export const isCarTypeFormValid = (form: CarTypeForm): boolean => {
    if (form.brand == null || form.model == null || form.battery == null) return false;
    if (form.leasing && (form.leasing.startDate == null || form.leasing.endDate == null || form.leasing.totalMileage == null)) {
        return false;
    }
    return true;
};

/** La limite de charge n'est proposée que pour les modèles qui la gèrent. */
export const supportsChargingLimit = (form: CarTypeForm): boolean =>
    form.battery !== null
    && (AUTHORISED_MODELS.includes(form.model?.value as CarAvailableModels) || form.brand?.value === CarMaker.NISSAN);

/**
 * Affichage du slider de limite de charge :
 * - `locked` : la voiture remonte sa limite (`carChargingLimit`), affichée sans pouvoir la modifier, quel que soit le modèle ;
 * - `editable` : sinon, l'utilisateur la saisit si le modèle la gère ;
 * - `hidden` : dans les autres cas.
 */
export type ChargingLimitMode = 'hidden' | 'locked' | 'editable';

/** Date de la dernière mise à jour de la limite par la voiture ; undefined si l'API ne l'a pas donnée ou si elle est illisible. */
export const chargingLimitUpdatedAt = (timestamp: string | undefined): Date | undefined => {
    if (timestamp === undefined) return undefined;
    const date = new Date(timestamp);
    return Number.isNaN(date.getTime()) ? undefined : date;
};

const pad = (value: number): string => String(value).padStart(2, '0');

/**
 * Légende de la limite bloquée : « Dernière mise à jour : 00:12 » (aujourd'hui), « … hier à 00:12 »,
 * « … le 24/11 à 00:12 », avec l'année seulement si ce n'est pas celle en cours. Les clés de traduction ont des espaces autour : on les retire.
 */
export const formatChargingLimitUpdate = (date: Date, now: Date, t: (key: string) => string): string => {
    const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    let when: string[];
    if (date.toDateString() === now.toDateString()) {
        when = [time];
    } else if (date.toDateString() === yesterday.toDateString()) {
        when = [t("yesterdayAt").trim(), time];
    } else {
        const day = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
        const fullDay = date.getFullYear() === now.getFullYear() ? day : `${day}/${date.getFullYear()}`;
        when = [t("the").trim(), fullDay, t("at").trim(), time];
    }
    return [t("lastUpdated").trim(), ...when].filter(part => part !== '').join(' ');
};

export const chargingLimitMode = (form: CarTypeForm, carChargingLimit: number | null): ChargingLimitMode => {
    if (carChargingLimit !== null) return 'locked';
    return supportsChargingLimit(form) ? 'editable' : 'hidden';
};

/* --------------------------------- conversions --------------------------------- */

export const formFromCarType = (carType: CarType): CarTypeForm => ({
    brand: brandOption(carType.getBrand()),
    model: modelOption(carType.getCarModel()),
    // l'index n'est pas conservé : 0 suffit, la batterie est retrouvée par ses caractéristiques
    battery: batteryOption({
        size: carType.getBatterySize(),
        max_ac_power: carType.getMaxAcCharging(),
        max_dc_power: carType.getMaxDcCharging(),
    }, 0),
    chargingLimit: carType.getChargingLimit(),
    leasing: carType.getLeasingData(),
    supportsV2G: carType.getSupportsV2G(),
});

/** À n'appeler que sur un formulaire valide. */
export const carTypeFromForm = (form: CarTypeForm): CarType => new CarType({
    brand: form.brand?.apiData as BrandApi,
    model: form.model?.apiData as ModelApi,
    battery: form.battery?.apiData as BatteryApi,
    chargingLimit: form.chargingLimit,
    leasing: form.leasing,
    supportsV2G: form.supportsV2G,
});

