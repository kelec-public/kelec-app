import AsyncStorage from "@react-native-async-storage/async-storage";
import NissanClient, { nissanSupportsChargeControl } from "../../../../src/lib/clients/carMakers/nissan/nissanClient";
import { NissanSession } from "../../../../src/lib/clients/carMakers/nissan/nissanSession";
import * as oneId from "../../../../src/lib/clients/carMakers/nissan/nissanOneId";
import { CarMakerClientErrors } from "../../../../src/lib/clients/carMakers/carMakerClient";
import { ChargePauseResumeAction, HvacStopAction } from "../../../../src/lib/clients/carMakers/renaultEnums";

const BFF = 'https://nci-bff-web-prod.apps.eu2.kamereon.io/bff-web';
const CAR_ADAPTER = 'https://alliance-platform-caradapter-prod.apps.eu2.kamereon.io/car-adapter';
const USER_ADAPTER = 'https://alliance-platform-usersadapter-prod.apps.eu2.kamereon.io/user-adapter';
const VIN = 'VNVFDD00000000001';
const EMAIL = 'me@example.com';

type Route = { status?: number; body?: unknown };

/** Answers each request with the first route whose key is contained in "METHOD url". */
const mockApi = (routes: Record<string, Route | (() => Route)>) => {
    const fetchMock = jest.fn(async (url: string, init?: RequestInit) => {
        const call = `${init?.method ?? 'GET'} ${url}`;
        const key = Object.keys(routes).find(candidate => call.includes(candidate));
        if (key === undefined) throw new Error(`Unexpected request: ${call}`);
        const route = routes[key];
        const { status = 200, body } = typeof route === 'function' ? route() : route;
        return {
            status,
            json: async () => {
                if (body === undefined) throw new Error('not JSON');
                return body;
            },
        };
    });
    global.fetch = fetchMock as unknown as typeof fetch;
    return fetchMock;
};

const TOKEN_ROUTES = {
    '/v1/oauth2/access_token': { body: { access_token: 'kmr-1', refresh_token: 'refresh-1', expires_in: 3600 } },
    '/v1/oauth2/refresh-token': { body: { access_token: 'kmr-2', expires_in: 3600 } },
};

const BATTERY = {
    data: {
        type: 'Car', id: VIN, attributes: {
            lastUpdateTime: '2026-12-18T10:00:00Z', batteryLevel: 64, batteryAutonomy: 210, plugStatus: 1, chargingStatus: 1, chargingRemainingTime: 95,
        },
    },
};

const SERVICES = [{ id: 299, activationState: 'ACTIVATED' }, { id: '319', state: 'ACTIVATED' }, { id: 303, activationState: 'DEACTIVATED' }];

const headersOf = (fetchMock: jest.Mock, fragment: string): Record<string, string> =>
    fetchMock.mock.calls.find(([url]) => url.includes(fragment))?.[1]?.headers;

const client = () => new NissanClient(EMAIL, 'password');

describe('NissanClient', () => {
    let loginSpy: jest.SpyInstance;

    beforeEach(async () => {
        await AsyncStorage.clear();
        loginSpy?.mockRestore();
        loginSpy = jest.spyOn(oneId, 'loginWithOneId').mockResolvedValue({ status: 'ok', idToken: 'one-id-token' });
    });

    it('exchanges the OneID token, then reuses the stored Kamereon token', async () => {
        const fetchMock = mockApi({ ...TOKEN_ROUTES, '/v2/cars/': { body: { data: { attributes: { totalMileage: 1234 } } } } });

        expect(await client().getCockpit(VIN)).toEqual({ hasError: false, apiData: { totalMileage: 1234 } });
        expect(await client().getCockpit(VIN)).toEqual({ hasError: false, apiData: { totalMileage: 1234 } });

        expect(loginSpy).toHaveBeenCalledTimes(1);
        const tokenCalls = fetchMock.mock.calls.filter(([url]) => url.includes('/oauth2/'));
        expect(tokenCalls).toHaveLength(1);
        expect(tokenCalls[0][0]).toBe(`${BFF}/v1/oauth2/access_token?platform=Android`);
        expect(tokenCalls[0][1].headers.Authorization).toBe('one-id-token');
        expect(headersOf(fetchMock, '/cockpit').Authorization).toBe('Bearer kmr-1');
        expect(headersOf(fetchMock, '/cockpit').Accept).toBe('*/*');
        expect(fetchMock.mock.calls.some(([url]) => url === `${CAR_ADAPTER}/v2/cars/${VIN}/cockpit`)).toBe(true);
    });

    it('shares one sign-in between simultaneous requests', async () => {
        mockApi({ ...TOKEN_ROUTES, '/cars/': { body: { data: { attributes: { gpsLatitude: 1 } } } } });

        await Promise.all([client().getCockpit(VIN), client().getLocation(VIN), client().getHVACStatus(VIN)]);

        expect(loginSpy).toHaveBeenCalledTimes(1);
    });

    it('refreshes a rejected token with the refresh token, without signing in again', async () => {
        let cockpitCalls = 0;
        const fetchMock = mockApi({
            ...TOKEN_ROUTES,
            '/cockpit': () => (++cockpitCalls === 2 ? { status: 401, body: { errors: [] } } : { body: { data: { attributes: { totalMileage: 5 } } } }),
        });

        await client().getCockpit(VIN);
        expect(await client().getCockpit(VIN)).toEqual({ hasError: false, apiData: { totalMileage: 5 } });

        expect(loginSpy).toHaveBeenCalledTimes(1);
        const refresh = fetchMock.mock.calls.find(([url]) => url.includes('/v1/oauth2/refresh-token'));
        expect(refresh?.[1].headers.Authorization).toBe('refresh-1');
        expect(JSON.parse(refresh?.[1].body)).toEqual({ scope: 'openid profile vehicles' });
        expect(fetchMock.mock.calls.filter(([url]) => url.includes('/cockpit')).pop()?.[1].headers.Authorization).toBe('Bearer kmr-2');
    });

    it('signs in again when the refresh token is rejected', async () => {
        mockApi({
            ...TOKEN_ROUTES,
            '/v1/oauth2/refresh-token': { status: 401, body: { error: 'invalid_grant' } },
            '/cockpit': { body: { data: { attributes: {} } } },
        });
        await client().getCockpit(VIN);

        const renewed = await NissanSession.getAccessToken(EMAIL, 'password', true);

        expect(renewed).toEqual({ status: 'ok', accessToken: 'kmr-1' });
        expect(loginSpy).toHaveBeenCalledTimes(2);
    });

    it('reports the sign-in error and makes no API call', async () => {
        loginSpy.mockResolvedValue({ status: 'error', error: CarMakerClientErrors.INVALID_CREDENTIALS });
        const fetchMock = mockApi({});

        expect(await client().login()).toEqual({ canLogin: false, errorMessage: CarMakerClientErrors.INVALID_CREDENTIALS });
        expect(await client().getBatteryStatus(VIN)).toEqual({ hasError: true, errorMessage: CarMakerClientErrors.INVALID_CREDENTIALS });
        expect(fetchMock.mock.calls.some(([url]) => url.includes('/cars/'))).toBe(false);
    });

    it('checks the password with a new sign-in, even when a session is stored', async () => {
        mockApi({ ...TOKEN_ROUTES, '/cockpit': { body: { data: { attributes: {} } } } });
        await client().getCockpit(VIN);
        loginSpy.mockResolvedValue({ status: 'error', error: CarMakerClientErrors.INVALID_CREDENTIALS });

        expect(await new NissanClient(EMAIL, 'typo').login()).toEqual({ canLogin: false, errorMessage: CarMakerClientErrors.INVALID_CREDENTIALS });
        expect(loginSpy).toHaveBeenLastCalledWith(EMAIL, 'typo');
    });

    it('lists the vehicles of the current user and stores their CAN generation', async () => {
        const fetchMock = mockApi({
            ...TOKEN_ROUTES,
            [`${USER_ADAPTER}/v1/users/current`]: { body: { userId: 'user 1' } },
            [`${BFF}/v1/users/user%201/vehicle`]: { body: { data: [{ vin: VIN, modelName: 'Micra', canGeneration: 'C1A_HS EVO', services: SERVICES }, { modelName: 'no vin' }] } },
        });

        const response = await client().getVehicles();

        expect(response).toEqual({ hasError: false, vehicles: [{ vin: VIN, modelName: 'Micra', canGeneration: 'C1A_HS EVO', services: SERVICES }] });
        expect(await AsyncStorage.getItem(`${VIN}/nissanCanGeneration`)).toBe('C1A_HS EVO');
        expect(JSON.parse(await AsyncStorage.getItem(`${VIN}/nissanServices`) ?? '')).toEqual([299, 319]);
        expect(await nissanSupportsChargeControl(VIN)).toBe(false);
        expect(headersOf(fetchMock, '/vehicle').isNewKMREnvironment).toBe('TRUE');
        expect(headersOf(fetchMock, '/users/current').isNewKMREnvironment).toBeUndefined();
    });

    it('reports an error when the vehicle list is unusable', async () => {
        mockApi({ ...TOKEN_ROUTES, '/v1/users/current': { body: {} } });
        expect(await client().getVehicles()).toEqual({ hasError: true, vehicles: [] });

        mockApi({ ...TOKEN_ROUTES, '/v1/users/current': { body: { userId: 'u' } }, '/vehicle': { status: 500, body: {} }, '/v5/users/u/cars': { status: 500, body: {} } });
        expect(await client().getVehicles()).toEqual({ hasError: true, vehicles: [] });
    });

    it('falls back to the other vehicle list and to the other charge history URL', async () => {
        const charges = [{ chargeStartDate: '2026-12-01T10:00:00Z' }];
        mockApi({
            ...TOKEN_ROUTES,
            '/v1/users/current': { body: { userId: 'u' } },
            '/vehicle': { status: 404, body: {} },
            '/v5/users/u/cars': { body: { data: [{ vin: VIN, canGeneration: 'C1A_HS EVO' }] } },
            [`${BFF}/v1/cars/${VIN}/charges`]: { status: 403, body: { errors: [] } },
            [`${CAR_ADAPTER}/v1/cars/${VIN}/charges?start=2000-01-01&end=2040-12-31`]: { body: { data: { attributes: { charges } } } },
        });

        expect((await client().getVehicles()).vehicles).toEqual([{ vin: VIN, canGeneration: 'C1A_HS EVO' }]);
        expect(await client().getChargesHistory(VIN)).toEqual({ hasError: false, apiData: charges });
    });

    it('reads the battery status with the stored CAN generation', async () => {
        await AsyncStorage.setItem(`${VIN}/nissanCanGeneration`, 'C1A HS');
        const fetchMock = mockApi({ ...TOKEN_ROUTES, '/battery-status': { body: BATTERY } });

        expect(await client().getBatteryStatus(VIN)).toEqual({ hasError: false, apiData: BATTERY.data.attributes });
        expect(fetchMock.mock.calls.some(([url]) => url === `${BFF}/v3/cars/${VIN}/battery-status?canGen=C1A%20HS`)).toBe(true);
    });

    it('finds the CAN generation in the vehicle list when it is not stored', async () => {
        const fetchMock = mockApi({
            ...TOKEN_ROUTES,
            '/v1/users/current': { body: { userId: 'u' } },
            '/vehicle': { body: { data: [{ vin: VIN, canGeneration: 'GEN5' }] } },
            '/battery-status': { body: BATTERY },
        });

        expect((await client().getBatteryStatus(VIN)).hasError).toBe(false);
        expect(fetchMock.mock.calls.some(([url]) => url.endsWith('/battery-status?canGen=GEN5'))).toBe(true);
    });

    it('treats a battery response without a level, an HTTP error, or a network failure as an error', async () => {
        await AsyncStorage.setItem(`${VIN}/nissanCanGeneration`, 'GEN5');
        const serverError = { hasError: true, errorMessage: CarMakerClientErrors.SERVER_ERROR };

        mockApi({ ...TOKEN_ROUTES, '/battery-status': { body: { data: { attributes: { plugStatus: 0 } } } } });
        expect(await client().getBatteryStatus(VIN)).toEqual(serverError);

        mockApi({ ...TOKEN_ROUTES, '/battery-status': { status: 502, body: { errors: [{ status: '502' }] } } });
        expect(await client().getBatteryStatus(VIN)).toEqual(serverError);

        global.fetch = jest.fn().mockRejectedValue(new Error('Network request failed'));
        expect(await client().getBatteryStatus(VIN)).toEqual(serverError);
    });

    it('asks the car for its position when the server has none', async () => {
        const fetchMock = mockApi({
            ...TOKEN_ROUTES,
            '/actions/refresh-location': { body: { data: { id: 'action-1' } } },
            '/location': { status: 404, body: { errors: [] } },
        });

        expect((await client().getLocation(VIN)).hasError).toBe(true);
        const refresh = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/actions/refresh-location'));
        expect(JSON.parse(refresh?.[1]?.body)).toEqual({ data: { type: 'RefreshLocation' } });
    });

    it('returns the charges of the history response', async () => {
        const charges = [{ chargeStartDate: '2026-12-01T10:00:00Z', chargeEnergyRecovered: 12.5 }];
        const fetchMock = mockApi({ ...TOKEN_ROUTES, '/charges': { body: { data: { attributes: { charges } } } } });

        expect(await client().getChargesHistory(VIN)).toEqual({ hasError: false, apiData: charges });
        expect(fetchMock.mock.calls.some(([url]) => url === `${BFF}/v1/cars/${VIN}/charges?start=20000101&end=20401231`)).toBe(true);

        mockApi({ ...TOKEN_ROUTES, '/charges': { body: { data: { attributes: {} } } } });
        expect((await client().getChargesHistory(VIN)).hasError).toBe(true);

        mockApi({ ...TOKEN_ROUTES, '/charges': { status: 404, body: { errors: [{ errorMessage: 'No charge history' }] } } });
        expect(await client().getChargesHistory(VIN)).toEqual({ hasError: false, apiData: [] });
    });

    it('classifies the charge limit response', async () => {
        mockApi({ ...TOKEN_ROUTES, '/minimum-charge-limit': { body: { data: { attributes: { stopChargingTarget: 80 } } } } });
        expect(await client().getChargeLimit(VIN)).toEqual({ status: 'ok', socTarget: 80 });

        mockApi({ ...TOKEN_ROUTES, '/minimum-charge-limit': { body: { data: { attributes: {} } } } });
        expect(await client().getChargeLimit(VIN)).toEqual({ status: 'unsupported' });

        mockApi({ ...TOKEN_ROUTES, '/minimum-charge-limit': { status: 404, body: { errors: [] } } });
        expect(await client().getChargeLimit(VIN)).toEqual({ status: 'unsupported' });

        mockApi({ ...TOKEN_ROUTES, '/minimum-charge-limit': { status: 503 } });
        expect(await client().getChargeLimit(VIN)).toEqual({ status: 'unavailable' });

        global.fetch = jest.fn().mockRejectedValue(new Error('Network request failed'));
        expect(await client().getChargeLimit(VIN)).toEqual({ status: 'unavailable' });
    });

    it('sends the climate and charge commands of the app', async () => {
        const fetchMock = mockApi({ ...TOKEN_ROUTES, 'POST': { body: { data: { type: 'Action', id: 'action-1' } } } });
        const bodyOf = (index: number) => JSON.parse(fetchMock.mock.calls.filter(([url]) => url.includes('/actions/'))[index][1].body);
        const urlOf = (index: number) => fetchMock.mock.calls.filter(([url]) => url.includes('/actions/'))[index][0];

        expect(await client().launchHVAC(VIN, 21)).toBe(true);
        expect(await client().stopHVAC(VIN, HvacStopAction.CANCEL)).toBe(true);
        expect(await client().pauseResumeCharge(VIN, ChargePauseResumeAction.PAUSE)).toBe(true);
        expect(await client().pauseResumeCharge(VIN, ChargePauseResumeAction.RESUME)).toBe(true);
        expect(await client().refreshBatteryStatus(VIN)).toBe(true);

        expect(urlOf(0)).toBe(`${CAR_ADAPTER}/v1/cars/${VIN}/actions/hvac-start`);
        expect(bodyOf(0)).toEqual({ data: { type: 'HvacStart', attributes: { action: 'start', targetTemperature: 21 } } });
        expect(bodyOf(1)).toEqual({ data: { type: 'HvacStart', attributes: { action: 'cancel' } } });
        expect(urlOf(2)).toBe(`${CAR_ADAPTER}/v1/cars/${VIN}/actions/charging-start`);
        expect(bodyOf(2)).toEqual({ data: { type: 'ChargingStart', attributes: { action: 'stop' } } });
        expect(bodyOf(3)).toEqual({ data: { type: 'ChargingStart', attributes: { action: 'start' } } });
        expect(urlOf(4)).toBe(`${CAR_ADAPTER}/v1/cars/${VIN}/actions/refresh-battery-status`);
        expect(bodyOf(4)).toEqual({ data: { type: 'RefreshBatteryStatus' } });
    });

    it('reports a refused command', async () => {
        mockApi({ ...TOKEN_ROUTES, 'POST': { status: 403, body: { errors: [{ status: '403' }] } } });
        expect(await client().launchHVAC(VIN, 21)).toBe(false);

        mockApi({ ...TOKEN_ROUTES, 'POST': { body: { errors: [] } } });
        expect(await client().pauseResumeCharge(VIN, ChargePauseResumeAction.PAUSE)).toBe(false);
    });

    it('forgets the session of an account', async () => {
        mockApi({ ...TOKEN_ROUTES, '/cockpit': { body: { data: { attributes: {} } } } });
        await client().getCockpit(VIN);
        await NissanSession.clear(EMAIL);
        await client().getCockpit(VIN);

        expect(loginSpy).toHaveBeenCalledTimes(2);
    });
});
