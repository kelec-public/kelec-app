import CarMakerClient, { CarMakerClientErrors } from "./carMakerClient";
import Charge from "../../../packages/kelec-charge-history/models/Charge";
import { ChargePauseResumeAction, HVACStatusEnum, HvacStopAction } from "./renaultEnums";
import { CarMaker } from "../accounts/account";
import { RenaultCredentials } from "./renaultCredentials";
import { V2GApiResponse, V2GApiSession } from "./renault/v2gApiResponse";
import { RenaultSocLevelsResult, parseSocLevelsResponse } from "./renault/socLevels";
import Config from 'react-native-config';

enum RenaultEndpoints {
    // 1st step, get gigya token
    GET_GIGYA_TOKEN = '/accounts.login',
    // 2nd step, get JWT token
    GET_JWT_TOKEN = '/accounts.getJWT',

    // get kamereon account id
    GET_KAMEREON_ACCOUNT_ID = '/commerce/v1/persons',

    // get kamereon account
    GET_KAMEREON_ACCOUNT = '/commerce/v1/accounts'

}

enum KamereonEndpoints {
    BATTERY_STATUS = 'battery-status',
    COCKPIT = 'cockpit',
    LOCATION = 'location',
    CHARGES = 'charges',
    CHARGES_SETTINGS = 'charging-settings',
    HVAC_STATUS = 'hvac-status'
}

enum ApiVersion {
    V1 = 'v1',
    V2 = 'v2'
}

// dict returned by the api call to get the gigya token
type GigyaTokenApiResponse = {
    errorCode: number;
    errorDetails: string;
    errorMessage: string;
    statusCode: number;
    statusReason: string;
    regToken?: string;
    data: {
        personId: string;
        gigyaDataCenter: string;
    }
    sessionInfo: {
        cookieName: string;
        cookieValue: string;
    }
}

// dict returned by the function getGigyaToken
export type GigyaTokenFunctionResponse = {
    canLogin: boolean;
    errorMessage?: string;
    cookieValue?: string;
    personId?: string;
    regToken?: string;
}

// dict returned by the api call to get the JWT token
type JWTTokenApiResponse = {
    errorCode: number;
    errorDetails?: string;
    errorMessage?: string;
    statusCode: number;
    statusReason: string;
    id_token?: string;
}

// dict returned by the function getJWTToken
type JWTTokenFunctionResponse = {
    canLogin: boolean;
    error?: string;
    errorMessage?: string;
    jwtToken?: string;
}

// dict returned by the api call to get the kamereon account id
type KamereonAccountIDApiResponse = {
    personId: string;
    firstName: string;
    lastName: string;
    accounts: {
        accountId: string;
        accountStatus: string;
        accountType: string;
    }[]
}

// dict returned by the function getKamereonAccountID
type KamereonAccountIDFunctionResponse = {
    canLogin: boolean;
    errorMessage?: string;
    firstName?: string;
    lastName?: string;
    kamereonAccountID?: string;
}



// dict returned by the function login
type LoginFunctionReponse = {
    canLogin: boolean;
    errorMessage?: string;
    kamereonAccountID?: string;
    firstName?: string;
    lastName?: string;
    regToken?: string;
}

type VehiclesFunctionResponse = {
    hasError: boolean;
    vehicles: VehicleLinkApi[];
}

type KamereonVehiclesApiResponse = {
    vehicleLinks?: VehicleLinkApi[];
}

type VehicleLinkApi = {
    vin: string;
    /** Absent pour certains véhicules du compte (ex. véhicule en cours de rattachement). */
    vehicleDetails?: {
        model?: {
            label: string;
            code?: string;
        }
        energy?: {
            code: string;
            lable: string;
        }
        registrationNumber?: string;
        registrationCountry?: {
            code: string;
        }
        assets?: Asset[];
    }
    /** Absent pour certains véhicules (ex. thermiques sans connectivité). */
    connectedStatus?: RenaultConnectedStatus;
}

/** Connectivité du véhicule, telle que renvoyée par l'API (champs principaux seulement, le reste est conservé tel quel). */
type RenaultConnectedStatus = {
    connected?: boolean;
    remoteSecurityProtocol?: string;
    connectivity?: {
        carGateway?: string;
        pairingMethod?: string;
        ccsArchitecture?: string;
        usageMode?: string;
        canArchitecture?: string;
    }[];
    services?: string[];
    applicableFeatures?: {
        featureId: number;
        status: string;
    }[];
    [key: string]: unknown;
}
type Asset = {
    assetType: string;
    viewpoint: string;
    renditions: {
        resolutionType: string;
        url: string;
    }[]
}

type KamereonVehiclesFunctionResponse = {
    hasError: boolean;
    vehicles: VehicleLinkApi[];
}




type BatteryStatusApiResponse = {
    data?: {
        type?: string;
        id: string;
        attributes?: BatteryStatus | CockpitStatus | ChargesHistory;
    }
}

type RenaultStatus = {
    hasError: boolean;
    errorMessage?: string;
    apiData?: any;
    regToken?: string;
}

type BatteryStatus = {
    timestamp?: string;
    batteryLevel?: number;
    batteryTemperature?: number;
    batteryAutonomy?: number;
    batteryCapacity?: number;
    batteryAvailableEnergy?: number;
    plugStatus?: number;
    chargingStatus?: number;
    chargingRemainingTime?: number;
    chargingInstantaneousPower?: number;
}

type ChargesHistory = {
    charges: Charge[]
}

type ChargeSettingsStatus = {
    dateTime: string;
    mode: ChargeMode;
    startDateTime: string; // only for delayed
    delay: number; // only for delayed
    schedules: ChargeSchedule[];
}

type HVACStatus = {
    internalTemperature?: number;
    hvacStatus?: HVACStatusEnum;
    socThreshold?: number;
    lastUpdateTime?: string;
}



enum ChargeMode {
    ALWAYS = 'always',
    SCHEDULED = 'scheduled',
    DELAYED = 'delayed',
}


type ChargeSchedule = {
    id: number;
    activated: boolean;
    monday: ChargeScheduleDay | null;
    tuesday: ChargeScheduleDay | null;
    wednesday: ChargeScheduleDay | null;
    thursday: ChargeScheduleDay | null;
    friday: ChargeScheduleDay | null;
    saturday: ChargeScheduleDay | null;
    sunday: ChargeScheduleDay | null;
}

type ChargeScheduleDay = {
    startTime: string;
    duration: number;
}

type CockpitStatus = {
    totalMileage?: number;
    fuelAutonomy?: number;
    fuelQuantity?: number;
}

type MapLocationStatus = {
    lastUpdateTime?: string;
    gpsLatitude?: number;
    gpsLongitude?: number;
}

class RenaultClient extends CarMakerClient {

    private static readonly GIGYA_URL = 'https://gigya-prod-eu1.renaultgroup.com';
    private static readonly GIGYA_API_KEY = Config.GIGYA_API_KEY ?? '';
    private static readonly KAMEREON_URL = 'https://api-wired-prod-1-euw1.wrd-aws.com';
    private static readonly KAMEREON_API_KEY = Config.KAMEREON_API_KEY ?? '';
    private static readonly MYRENAULT_API_URL = 'https://apis.renault.com/myr/api/v1';

    kamereonAccountID: string;

    constructor(email: string, password: string, kamereonAccountID?: string) {
        super(email, password);
        this.kamereonAccountID = kamereonAccountID ?? '';
    }


    private readonly getGigyaToken = async (): Promise<GigyaTokenFunctionResponse> => {
        // d'abord on vérifie si l'utilisateur n'a pas déjà un cookieValue stocké
        const storedCookieValue = await RenaultCredentials.getCookieValue(this.getEmail());
        if (storedCookieValue !== null) {
            return storedCookieValue
        }

        // sinon on le récupère
        const url = RenaultClient.GIGYA_URL + RenaultEndpoints.GET_GIGYA_TOKEN;
        const body = {
            loginID: this.getEmail(),
            password: this.getPassword(),
            include: 'data',
            APIKey: RenaultClient.GIGYA_API_KEY ?? ''
        }
        return new Promise((resolve, reject) => {
            fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: new URLSearchParams(body).toString()
            }).then((response) => {
                response.json().then((data: unknown) => {
                    const typedData = data as GigyaTokenApiResponse;
                    switch (typedData.statusCode) {
                        // good creds
                        case 200: {
                            // on stocke le cookieValue pour les prochaines connexions
                            RenaultCredentials.storeCookieValue(this.getEmail(), {
                                canLogin: true,
                                cookieValue: typedData.sessionInfo.cookieValue,
                                personId: typedData.data.personId
                            });
                            resolve({
                                canLogin: true,
                                cookieValue: typedData.sessionInfo.cookieValue,
                                personId: typedData.data.personId
                            });
                            break;
                        }
                        // bad creds
                        case 403:
                            switch (typedData.errorDetails) {
                                case "Pending Two-Factor Authentication":
                                    resolve({
                                        canLogin: false,
                                        errorMessage: CarMakerClientErrors.PENDING_TFA,
                                        regToken: typedData.regToken
                                    });
                                    break;
                                case "Account temporarily locked out":
                                    resolve({
                                        canLogin: false,
                                        errorMessage: CarMakerClientErrors.ACCOUNT_LOCKED
                                    });
                                    break;
                                case "invalid loginID or password":
                                    resolve({
                                        canLogin: false,
                                        errorMessage: CarMakerClientErrors.INVALID_CREDENTIALS
                                    });
                                    break;
                                default:
                                    resolve({
                                        canLogin: false,
                                        errorMessage: typedData.errorMessage ?? CarMakerClientErrors.SERVER_ERROR
                                    })
                                    break;
                            }
                            break;
                        default:
                            resolve({
                                canLogin: false,
                                errorMessage: typedData.errorMessage ?? CarMakerClientErrors.SERVER_ERROR
                            });
                            break;
                    }
                }).catch((error: Error) => {
                    resolve({
                        canLogin: false,
                        errorMessage: CarMakerClientErrors.SERVER_ERROR
                    });
                });
            }).catch((error) => {
                resolve({
                    canLogin: false,
                    errorMessage: CarMakerClientErrors.SERVER_ERROR
                });
            });

        });
    };

    private readonly getJWTToken = async (cookieValue: string): Promise<JWTTokenFunctionResponse> => {
        // d'abord on vérifie s'il n'y a pas un token déjà stocké
        const storedJWT = await RenaultCredentials.getJWTStored(this.getEmail());
        if (storedJWT !== null) {
            return {
                canLogin: true,
                jwtToken: storedJWT
            };
        }
        const url = `${RenaultClient.GIGYA_URL}${RenaultEndpoints.GET_JWT_TOKEN}`;
        const body = {
            fields: 'data.personId,data.gigyaDataCenter',
            expiration: String(1800),
            APIKey: RenaultClient.GIGYA_API_KEY ?? '',
            login_token: cookieValue
        }
        return new Promise((resolve, reject) => {
            fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: new URLSearchParams(body).toString()
            }).then((response) => {
                response.json().then((data: unknown) => {
                    const typedData = data as JWTTokenApiResponse
                    if (typedData.statusCode === 200 && typedData.id_token !== undefined) {
                        RenaultCredentials.storeJWT(this.getEmail(), typedData.id_token);
                        resolve({
                            canLogin: true,
                            jwtToken: typedData.id_token
                        });
                    } else {
                        if (typedData.errorDetails == "Unauthorized user") {
                            // le cookie value a probablement expiré il faut le supprimer pour le regénérer
                            RenaultCredentials.clearCredentials(this.getEmail());
                        }
                        resolve({
                            canLogin: false,
                            errorMessage: CarMakerClientErrors.SERVER_ERROR
                        });
                    }
                }).catch((error: Error) => {
                    resolve({
                        canLogin: false,
                        errorMessage: CarMakerClientErrors.SERVER_ERROR
                    });
                });
            }).catch(() => {
                resolve({
                    canLogin: false,
                    errorMessage: CarMakerClientErrors.SERVER_ERROR
                });
            });
        });
    };

    private readonly getKamereonAccountID = async (jwtToken: string, gigyaPersonID: string, carMaker: CarMaker): Promise<KamereonAccountIDFunctionResponse> => {
        const url = `${RenaultClient.KAMEREON_URL}${RenaultEndpoints.GET_KAMEREON_ACCOUNT_ID}/${gigyaPersonID}?country=FR`;

        return new Promise((resolve, reject) => {
            fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    'x-gigya-id_token': jwtToken,
                    'apikey': RenaultClient.KAMEREON_API_KEY
                }
            }).then((response) => {
                response.json().then((data: unknown) => {
                    const typedData = data as KamereonAccountIDApiResponse;
                    const accounts = typedData.accounts;
                    for (let account of accounts) {
                        if (
                            (carMaker === CarMaker.DACIA && account.accountType === 'MYDACIA' ||
                                carMaker === CarMaker.RENAULT && account.accountType === 'MYRENAULT' ||
                                carMaker === CarMaker.ALPINE && account.accountType === 'MYALPINE')
                            && account.accountStatus === 'ACTIVE'
                        ) {
                            resolve({
                                canLogin: true,
                                kamereonAccountID: account.accountId,
                                firstName: typedData.firstName,
                                lastName: typedData.lastName
                            });
                            return;
                        }
                    }
                    resolve({
                        canLogin: false,
                        errorMessage: CarMakerClientErrors.SERVER_ERROR
                    });
                }).catch((error: Error) => {
                    resolve({
                        canLogin: false,
                        errorMessage: CarMakerClientErrors.SERVER_ERROR
                    });
                });
            }).catch(() => {
                resolve({
                    canLogin: false,
                    errorMessage: CarMakerClientErrors.SERVER_ERROR
                })
            });

        });
    }

    private readonly getKamereonVehicles = async (kamereonAccountID: string, JWTToken: string): Promise<KamereonVehiclesFunctionResponse> => {
        const url = `${RenaultClient.MYRENAULT_API_URL}/accounts/${kamereonAccountID}/connected-vehicles?country=FR`;
        try {
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    'x-gigya-id_token': JWTToken,
                    'apikey': RenaultClient.KAMEREON_API_KEY
                }
            });
            const data: KamereonVehiclesApiResponse = await response.json();
            if (data.vehicleLinks !== undefined) {
                return {
                    hasError: false,
                    vehicles: data.vehicleLinks
                }
            }
            return {
                hasError: true,
                vehicles: []
            }
        } catch {
            return {
                hasError: true,
                vehicles: []
            }
        }
    }

    private readonly handleBatteryStatus = (data: BatteryStatusApiResponse): RenaultStatus => {
        const dataFormatted = data.data?.attributes as unknown as BatteryStatus;
        if (dataFormatted.timestamp) {
            return ({
                hasError: false,
                apiData: dataFormatted
            });
        } else {
            return ({
                hasError: true,

            });
        }
    }

    private readonly handleCockpitStatus = (data: BatteryStatusApiResponse): RenaultStatus => {
        const dataFormatted = data.data?.attributes as unknown as CockpitStatus;
        if (dataFormatted.totalMileage) {
            return ({
                hasError: false,
                apiData: dataFormatted
            });
        } else {
            return ({
                hasError: true,

            });
        }
    }

    private readonly handleLocationStatus = (data: BatteryStatusApiResponse): RenaultStatus => {
        const dataFormatted = data.data?.attributes as unknown as MapLocationStatus;
        if (dataFormatted.lastUpdateTime) {
            return ({
                hasError: false,
                apiData: dataFormatted
            });
        } else {
            return ({
                hasError: true,

            });
        }
    }

    private readonly handleChargesHistory = (data: BatteryStatusApiResponse): RenaultStatus => {
        const dataFormatted = data.data?.attributes as unknown as ChargesHistory;
        if (dataFormatted.charges) {
            const usableCharges = [];
            for (let charge of dataFormatted.charges) {
                if (charge.chargeEndDate !== undefined && (charge.chargeDuration ?? 0) > 0 && (charge.chargeEnergyRecovered ?? 1) > 0) {
                    usableCharges.push(charge);
                }
            }
            return ({
                hasError: false,
                apiData: usableCharges
            });
        } else {
            return ({
                hasError: true,

            });

        }
    }

    private readonly handleChargeSettings = (data: BatteryStatusApiResponse): RenaultStatus => {
        const dataFormatted = data.data?.attributes as unknown as ChargeSettingsStatus;
        if (dataFormatted.dateTime) {
            return ({
                hasError: false,
                apiData: dataFormatted
            });
        }
        return ({
            hasError: true,
        });

    }

    private readonly handleHVACStatus = (data: BatteryStatusApiResponse): RenaultStatus => {
        const dataFormatted = data.data?.attributes as unknown as HVACStatus;
        if (dataFormatted.lastUpdateTime && dataFormatted.hvacStatus) {
            return ({
                hasError: false,
                apiData: dataFormatted
            });
        }
        return ({
            hasError: true,
        });
    }

    static readonly handleError = (data: any): string => {
        // returns empty string if there is no error, else returns the error message
        try {
            if (data.errors.length > 0) {
                return data.errors[0].errorCode;
            }
            return "";
        } catch {
            return "";
        }

    }

    private readonly getKamereonEndpoint = async (endpoint: KamereonEndpoints, apiVersion: ApiVersion, vin: string, JWTToken: string, urlArgs: { key: string, value: string }[] = []): Promise<RenaultStatus> => {
        let url = `${RenaultClient.KAMEREON_URL}${RenaultEndpoints.GET_KAMEREON_ACCOUNT}/${this.kamereonAccountID}/kamereon/kca/car-adapter/${apiVersion}/cars/${vin}/${endpoint}?country=FR`;
        urlArgs.forEach((arg) => {
            url += `&${arg.key}=${arg.value}`;
        });
        try {
            const request = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    'x-gigya-id_token': JWTToken,
                    'apikey': RenaultClient.KAMEREON_API_KEY
                }
            });
            const data: BatteryStatusApiResponse = await request.json();
            const error = RenaultClient.handleError(data);
            if (error !== "") {
                return {
                    hasError: true,
                    errorMessage: error
                }
            }
            switch (endpoint) {
                case KamereonEndpoints.BATTERY_STATUS: {
                    return this.handleBatteryStatus(data);
                }
                case KamereonEndpoints.COCKPIT: {
                    return this.handleCockpitStatus(data);
                }
                case KamereonEndpoints.LOCATION: {
                    return this.handleLocationStatus(data);
                }
                case KamereonEndpoints.CHARGES: {
                    return this.handleChargesHistory(data);
                }
                case KamereonEndpoints.CHARGES_SETTINGS: {
                    return this.handleChargeSettings(data);
                }
                case KamereonEndpoints.HVAC_STATUS: {
                    return this.handleHVACStatus(data);
                }
            }
        } catch (error: any) {
            const errorMessage = error.message;
            if (errorMessage?.includes("err.func")) {
                throw error;
            }
            return {
                hasError: true,
                errorMessage: CarMakerClientErrors.SERVER_ERROR
            }
        }
    }

    private readonly launchHVACApi = async (jwtToken: string, vin: string, temperature: number): Promise<boolean> => {
        const body = {
            data: {
                type: 'HvacStart',
                id: "-------",
                attributes: {
                    action: 'start',
                    id: "-------",
                    targetTemperature: temperature
                }
            }
        }
        return this.postHVACAction(jwtToken, vin, body);
    };

    private readonly stopHVACApi = async (jwtToken: string, vin: string, action: HvacStopAction): Promise<boolean> => {
        const body = {
            data: {
                type: 'HvacStart',
                attributes: {
                    action
                }
            }
        }
        return this.postHVACAction(jwtToken, vin, body);
    };

    // lancement et arrêt passent par le même endpoint, seule l'action du body change
    private readonly postHVACAction = async (jwtToken: string, vin: string, body: object): Promise<boolean> => {
        const url = `${RenaultClient.KAMEREON_URL}/commerce/v1/accounts/${this.kamereonAccountID}/kamereon/kca/car-adapter/v1/cars/${vin}/actions/hvac-start?country=FR`;
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/vnd.api+json',
                    'apikey': RenaultClient.KAMEREON_API_KEY,
                    'x-gigya-id_token': jwtToken
                },
                body: JSON.stringify(body)
            })
            const data = await response.json();
            try {
                return data.data.type === "HvacStart" && data.data.id !== undefined;
            } catch {
                return false;
            }
        } catch {
            return false;
        }
    };

    getKamereonAccount = async (carMaker: CarMaker = CarMaker.RENAULT): Promise<LoginFunctionReponse> => {
        if (this.kamereonAccountID !== undefined && this.kamereonAccountID !== '') {
            return {
                canLogin: true,
                kamereonAccountID: this.kamereonAccountID
            };
        }
        const gigyaToken = await this.getGigyaToken();
        if (!gigyaToken.canLogin) {
            return {
                canLogin: false,
                errorMessage: gigyaToken.errorMessage,
                regToken: gigyaToken.regToken
            };
        }
        const jwtToken = await this.getJWTToken(gigyaToken.cookieValue!);
        if (!jwtToken.canLogin) {
            return {
                canLogin: false,
                errorMessage: jwtToken.errorMessage
            };
        }
        const kamereonAccountID = await this.getKamereonAccountID(jwtToken.jwtToken!, gigyaToken.personId!, carMaker);
        if (!kamereonAccountID.canLogin) {
            return {
                canLogin: false,
                errorMessage: kamereonAccountID.errorMessage
            };
        } else {
            return {
                canLogin: true,
                kamereonAccountID: kamereonAccountID.kamereonAccountID,
                firstName: kamereonAccountID.firstName,
                lastName: kamereonAccountID.lastName
            }
        }
    }

    getVehicles = async (): Promise<VehiclesFunctionResponse> => {
        const gigyaToken = await this.getGigyaToken();
        if (!gigyaToken.canLogin) {
            return {
                hasError: true,
                vehicles: []
            };
        }
        const jwtToken = await this.getJWTToken(gigyaToken.cookieValue!);
        if (!jwtToken.canLogin) {
            return {
                hasError: true,
                vehicles: []
            };
        }

        const kamereonVehicles = await this.getKamereonVehicles(this.kamereonAccountID, jwtToken.jwtToken!);
        return kamereonVehicles;
    }

    getBatteryStatus = async (vin: string): Promise<RenaultStatus> => {
        const gigyaToken = await this.getGigyaToken();
        if (!gigyaToken.canLogin) {
            switch (gigyaToken.errorMessage) {
                case CarMakerClientErrors.ACCOUNT_LOCKED:
                    return {
                        hasError: true,
                        errorMessage: CarMakerClientErrors.ACCOUNT_LOCKED
                    }
                case CarMakerClientErrors.INVALID_CREDENTIALS:
                    return {
                        hasError: true,
                        errorMessage: CarMakerClientErrors.INVALID_CREDENTIALS
                    }
                case CarMakerClientErrors.PENDING_TFA:
                    return {
                        hasError: true,
                        errorMessage: CarMakerClientErrors.PENDING_TFA,
                        regToken: gigyaToken.regToken
                    }
                default:
                    return {
                        hasError: true,
                        errorMessage: gigyaToken.errorMessage ?? CarMakerClientErrors.SERVER_ERROR
                    }
            }
        }
        const jwtToken = await this.getJWTToken(gigyaToken.cookieValue!);
        if (!jwtToken.canLogin) {
            return {
                hasError: true,
                errorMessage: CarMakerClientErrors.SERVER_ERROR
            };
        }
        const batteryStatus = await this.getKamereonEndpoint(KamereonEndpoints.BATTERY_STATUS, ApiVersion.V2, vin, jwtToken.jwtToken!);
        return batteryStatus;


    }

    getCockpit = async (vin: string): Promise<RenaultStatus> => {
        const gigyaToken = await this.getGigyaToken();
        if (!gigyaToken.canLogin) {
            return {
                hasError: true,
            };
        }
        const jwtToken = await this.getJWTToken(gigyaToken.cookieValue!);
        if (!jwtToken.canLogin) {
            return {
                hasError: true,
            };
        }
        const batteryStatus = await this.getKamereonEndpoint(KamereonEndpoints.COCKPIT, ApiVersion.V1, vin, jwtToken.jwtToken!);
        return batteryStatus;
    }

    getLocation = async (vin: string): Promise<RenaultStatus> => {
        const gigyaToken = await this.getGigyaToken();
        if (!gigyaToken.canLogin) {
            return {
                hasError: true,
            };
        }
        const jwtToken = await this.getJWTToken(gigyaToken.cookieValue!);
        if (!jwtToken.canLogin) {
            return {
                hasError: true,
            };
        }
        const locationStatus = await this.getKamereonEndpoint(KamereonEndpoints.LOCATION, ApiVersion.V1, vin, jwtToken.jwtToken!);
        return locationStatus
    }

    getHVACStatus = async (vin: string): Promise<RenaultStatus> => {
        const gigyaToken = await this.getGigyaToken();
        if (!gigyaToken.canLogin) {
            return {
                hasError: true,
            };
        }
        const jwtToken = await this.getJWTToken(gigyaToken.cookieValue!);
        if (!jwtToken.canLogin) {
            return {
                hasError: true,
            };
        }
        const hvacStatus = await this.getKamereonEndpoint(KamereonEndpoints.HVAC_STATUS, ApiVersion.V1, vin, jwtToken.jwtToken!);
        return hvacStatus
    }

    launchHVAC = async (vin: string, temperature: number): Promise<boolean> => {
        const gigyaToken = await this.getGigyaToken();
        if (!gigyaToken.canLogin) {
            return false;
        }
        const jwtToken = await this.getJWTToken(gigyaToken.cookieValue!);
        if (!jwtToken.canLogin) {
            return false;
        }
        const hasLaunched = await this.launchHVACApi(jwtToken.jwtToken!, vin, temperature);
        return hasLaunched;
    }

    stopHVAC = async (vin: string, action: HvacStopAction): Promise<boolean> => {
        const { canLogin: gigyaOk, cookieValue } = await this.getGigyaToken();
        if (!gigyaOk || cookieValue === undefined) {
            return false;
        }
        const { canLogin: jwtOk, jwtToken } = await this.getJWTToken(cookieValue);
        if (!jwtOk || jwtToken === undefined) {
            return false;
        }
        return this.stopHVACApi(jwtToken, vin, action);
    }

    /**
     * Met en pause ou reprend la charge (adapter `kcm`, comme renault-api pour la Spring `XBG1VE`).
     * true si l'API accepte la commande (réponse `ChargePauseResume` avec un `id`).
     */
    pauseResumeCharge = async (vin: string, action: ChargePauseResumeAction): Promise<boolean> => {
        const { canLogin: gigyaOk, cookieValue } = await this.getGigyaToken();
        if (!gigyaOk || cookieValue === undefined) return false;
        const { canLogin: jwtOk, jwtToken } = await this.getJWTToken(cookieValue);
        if (!jwtOk || jwtToken === undefined) return false;

        const url = `${RenaultClient.KAMEREON_URL}${RenaultEndpoints.GET_KAMEREON_ACCOUNT}/${this.kamereonAccountID}/kamereon/kcm/v1/vehicles/${vin}/charge/pause-resume?country=FR`;
        const body = {
            data: {
                type: 'ChargePauseResume',
                attributes: { action },
            },
        };
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/vnd.api+json',
                    'apikey': RenaultClient.KAMEREON_API_KEY,
                    'x-gigya-id_token': jwtToken,
                },
                body: JSON.stringify(body),
            });
            const data = await response.json();
            return data?.data?.type === 'ChargePauseResume' && data?.data?.id !== undefined;
        } catch {
            return false;
        }
    }

    getChargesHistory = async (vin: string): Promise<RenaultStatus> => {
        const gigyaToken = await this.getGigyaToken();
        if (!gigyaToken.canLogin) {
            return {
                hasError: true,
            };
        }
        const jwtToken = await this.getJWTToken(gigyaToken.cookieValue!);
        if (!jwtToken.canLogin) {
            return {
                hasError: true,
            };
        }
        const urlArgs = [
            {
                key: 'start',
                value: '2000-01-01'
            },
            {
                key: 'end',
                value: '2040-12-31'
            }
        ];
        const chargesHistory = await this.getKamereonEndpoint(KamereonEndpoints.CHARGES, ApiVersion.V1, vin, jwtToken.jwtToken!, urlArgs);
        return chargesHistory;
    }

    getV2GChargesHistory = async (vin: string): Promise<V2GApiSession[]> => {
        const gigyaToken = await this.getGigyaToken();
        if (!gigyaToken.canLogin) throw new Error(CarMakerClientErrors.SERVER_ERROR);
        const jwtToken = await this.getJWTToken(gigyaToken.cookieValue!);
        if (!jwtToken.canLogin) throw new Error(CarMakerClientErrors.SERVER_ERROR);
        const urlArgs = [
            {
                key: 'start',
                value: '2000-01-01'
            },
            {
                key: 'end',
                value: '2040-12-31'
            },
            {
                key: 'country',
                value: 'FR'
            }
        ];
        let url = `https://api-wired-prod-1-euw1.wrd-aws.com/wired/lkcd/v1/accounts/${this.kamereonAccountID}/lkcd/vss/v1/cars/${vin}/sessions?country=FR`;
        urlArgs.forEach((arg) => {
            url += `&${arg.key}=${arg.value}`;
        });
        try {
            const request = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    'x-gigya-id_token': jwtToken.jwtToken!,
                    'apikey': RenaultClient.KAMEREON_API_KEY
                }
            });
            const data: V2GApiResponse = await request.json();
            const error = RenaultClient.handleError(data);
            if (error !== "") {
                throw new Error(error);
            }

            if ((data._embedded?.sessions?.length ?? 0) > 0) {
                return data._embedded?.sessions ?? [];
            } else {
                throw new Error(CarMakerClientErrors.SERVER_ERROR);
            }
        } catch {
            throw new Error(CarMakerClientErrors.SERVER_ERROR);
        }
    }

    getChargeSettings = async (vin: string): Promise<RenaultStatus> => {
        const gigyaToken = await this.getGigyaToken();
        if (!gigyaToken.canLogin) {
            return {
                hasError: true,
            };
        }
        const jwtToken = await this.getJWTToken(gigyaToken.cookieValue!);
        if (!jwtToken.canLogin) {
            return {
                hasError: true,
            };
        }
        const chargeSettings = await this.getKamereonEndpoint(KamereonEndpoints.CHARGES_SETTINGS, ApiVersion.V1, vin, jwtToken.jwtToken!);
        return chargeSettings;
    }

    /** Limite de charge réglée dans la voiture (adapter `kcm`, et non `kca` comme les autres données). */
    getSocLevels = async (vin: string): Promise<RenaultSocLevelsResult> => {
        const { canLogin: gigyaOk, cookieValue } = await this.getGigyaToken();
        if (!gigyaOk || cookieValue === undefined) return { status: 'unavailable' };
        const { canLogin: jwtOk, jwtToken } = await this.getJWTToken(cookieValue);
        if (!jwtOk || jwtToken === undefined) return { status: 'unavailable' };

        const url = `${RenaultClient.KAMEREON_URL}${RenaultEndpoints.GET_KAMEREON_ACCOUNT}/${this.kamereonAccountID}/kamereon/kcm/v1/vehicles/${vin}/ev/soc-levels?country=FR`;
        try {
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    'x-gigya-id_token': jwtToken,
                    'apikey': RenaultClient.KAMEREON_API_KEY
                }
            });
            let body: unknown = null;
            try {
                body = await response.json();
            } catch {
                body = null;
            }
            return parseSocLevelsResponse(response.status, body);
        } catch {
            return { status: 'unavailable' };
        }
    }
}
export type { VehicleLinkApi, RenaultConnectedStatus, RenaultStatus, BatteryStatus, CockpitStatus, MapLocationStatus, ChargesHistory, ChargeSettingsStatus, ChargeSchedule, HVACStatus };
export default RenaultClient;
