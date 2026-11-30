import AsyncStorage from '@react-native-async-storage/async-storage';
import RenaultClient from '../../../../src/lib/clients/carMakers/renaultClient';
import { parseSocLevelsResponse } from '../../../../src/lib/clients/carMakers/renault/socLevels';

describe('parseSocLevelsResponse', () => {
    test('200 avec une limite valide : ok', () => {
        expect(parseSocLevelsResponse(200, { lastEnergyUpdateTimestamp: '2025-04-18T06:51:09Z', socMin: 20, socTarget: 80 }))
            .toEqual({ status: 'ok', socTarget: 80, lastEnergyUpdateTimestamp: '2025-04-18T06:51:09Z' });
        expect(parseSocLevelsResponse(200, { socTarget: 100 })).toEqual({ status: 'ok', socTarget: 100, lastEnergyUpdateTimestamp: undefined });
    });

    test('200 sans limite valide : non compatible', () => {
        expect(parseSocLevelsResponse(200, { socMin: 20 })).toEqual({ status: 'unsupported' });
        expect(parseSocLevelsResponse(200, { socTarget: 0 })).toEqual({ status: 'unsupported' });
        expect(parseSocLevelsResponse(200, { socTarget: 101 })).toEqual({ status: 'unsupported' });
        expect(parseSocLevelsResponse(200, { socTarget: 80.5 })).toEqual({ status: 'unsupported' });
        expect(parseSocLevelsResponse(200, { socTarget: '80' })).toEqual({ status: 'unsupported' });
    });

    test('4xx : non compatible, sauf délai et quota', () => {
        expect(parseSocLevelsResponse(400, { errors: [{ errorCode: 'x' }] })).toEqual({ status: 'unsupported' });
        expect(parseSocLevelsResponse(403, null)).toEqual({ status: 'unsupported' });
        expect(parseSocLevelsResponse(404, null)).toEqual({ status: 'unsupported' });
        expect(parseSocLevelsResponse(408, null)).toEqual({ status: 'unavailable' });
        expect(parseSocLevelsResponse(429, null)).toEqual({ status: 'unavailable' });
    });

    test('5xx ou corps illisible : échec temporaire', () => {
        expect(parseSocLevelsResponse(500, { socTarget: 80 })).toEqual({ status: 'unavailable' });
        expect(parseSocLevelsResponse(503, null)).toEqual({ status: 'unavailable' });
        expect(parseSocLevelsResponse(200, null)).toEqual({ status: 'unavailable' });
    });
});

describe('getSocLevels', () => {
    // les jetons de connexion sont mis en cache entre deux appels
    beforeEach(async () => { await AsyncStorage.clear(); });

    const gigyaOk = { json: jest.fn().mockResolvedValue({ statusCode: 200, data: { personId: 'personId' }, sessionInfo: { cookieName: 'n', cookieValue: 'v' } }) };
    const jwtOk = { json: jest.fn().mockResolvedValue({ statusCode: 200, id_token: 'id_token' }) };

    test("appelle l'adapter kcm et lit la limite", async () => {
        global.fetch = jest.fn()
            .mockResolvedValueOnce(gigyaOk)
            .mockResolvedValueOnce(jwtOk)
            .mockResolvedValueOnce({ status: 200, json: jest.fn().mockResolvedValue({ socTarget: 85 }) }) as any;

        const result = await new RenaultClient('email', 'password', 'accountId').getSocLevels('VIN1');

        expect(result).toEqual({ status: 'ok', socTarget: 85, lastEnergyUpdateTimestamp: undefined });
        expect((global.fetch as jest.Mock).mock.calls[2][0])
            .toBe('https://api-wired-prod-1-euw1.wrd-aws.com/commerce/v1/accounts/accountId/kamereon/kcm/v1/vehicles/VIN1/ev/soc-levels?country=FR');
    });

    test('connexion impossible ou réseau en erreur : échec temporaire', async () => {
        global.fetch = jest.fn().mockResolvedValueOnce({ json: jest.fn().mockResolvedValue({ statusCode: 401 }) }) as any;
        expect(await new RenaultClient('email', 'password', 'accountId').getSocLevels('VIN1')).toEqual({ status: 'unavailable' });

        global.fetch = jest.fn()
            .mockResolvedValueOnce(gigyaOk)
            .mockResolvedValueOnce(jwtOk)
            .mockRejectedValueOnce(new Error('network')) as any;
        expect(await new RenaultClient('email', 'password', 'accountId').getSocLevels('VIN1')).toEqual({ status: 'unavailable' });
    });

    test('réponse 4xx non JSON : non compatible', async () => {
        global.fetch = jest.fn()
            .mockResolvedValueOnce(gigyaOk)
            .mockResolvedValueOnce(jwtOk)
            .mockResolvedValueOnce({ status: 404, json: jest.fn().mockRejectedValue(new Error('not json')) }) as any;
        expect(await new RenaultClient('email', 'password', 'accountId').getSocLevels('VIN1')).toEqual({ status: 'unsupported' });
    });
});
