//
//  OpenCarRequests.swift
//  Kelec
//
//  The car to show, asked by Spotlight, a Quick Action or a widget (src/packages/kelec-car-shortcuts).
//  The request waits until the RN app reads it (it may not be started yet), and the listener (the Turbo Module,
//  OpenCarRequestsModule.mm) tells the app a request arrived.
//

import Foundation

/// Told when a request arrives. Kept weakly: the Turbo Module goes away with the React instance.
@objc protocol OpenCarRequestsListener: AnyObject {
  func openCarRequested()
}

@objc final class OpenCarRequests: NSObject {
  // main queue only
  private static var pendingVin: String?
  private static weak var listener: OpenCarRequestsListener?

  static func request(vin: String) {
    DispatchQueue.main.async {
      pendingVin = vin
      listener?.openCarRequested()
    }
  }

  @objc static func setListener(_ newListener: OpenCarRequestsListener) {
    DispatchQueue.main.async { listener = newListener }
  }

  // the VIN of the last request, nil when there is none; a request is only read once
  @objc static func consume(_ completion: @escaping (String?) -> Void) {
    DispatchQueue.main.async {
      let vin = pendingVin
      pendingVin = nil
      completion(vin)
    }
  }
}
