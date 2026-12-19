import Foundation

// Nissan is only supported in the React Native app: widgets, the watch and Siri report a server error
// instead of showing another car maker's data.
public struct NissanApiClient: ApiClient {
    public init() {}

    public mutating func setPassword(password: String) {}

    public mutating func setCookieValue(cookieValue: String) {}

    public func getVehicleInfo(vin: String) async throws -> ApiHandler {
        throw ApiClientError.serverError
    }

    public func launchHvac(vin: String, temperature: Int) async throws -> Bool {
        return false
    }

    public func getMapCoordinates(vin: String) async throws -> (Latitude, Longitude) {
        throw ApiClientError.serverError
    }
}
