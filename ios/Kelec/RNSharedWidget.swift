//
//  RNSharedWidget.swift
//  Kelec
//
//  Data shared with the widgets, the Siri intent and the watch (src/lib/storage/sharedPlatformsData.tsx).
//  Called by the Turbo Module RNSharedWidgetModule.mm, which turns the results into promises.
//

import CryptoKit
import Foundation
import WidgetKit

@objc final class RNSharedWidget: NSObject {

  // MARK: App Group (account, preferences, car images, widget logs, mileage history...)

  // the value is stored as a String: the widgets and the watch decode it with SharedStore.
  // false when the App Group can't be opened
  @objc static func setData(_ key: String, value: String) -> Bool {
    guard let userDefaults = AppGroup.userDefaults else {
      return false
    }
    userDefaults.set(value, forKey: key)
    scheduleWidgetsReload()
    if key == StorageKey.account || key.hasSuffix("/image") {
      scheduleCarShortcutsUpdate()
    }
    return true
  }

  // nil when the key is missing. Values written by the widgets are Data, the ones written by RN are String
  @objc static func getData(_ key: String) -> String? {
    let stored = AppGroup.userDefaults?.object(forKey: key)
    if let value = stored as? String {
      return value
    }
    if let data = stored as? Data {
      return String(data: data, encoding: .utf8)
    }
    return nil
  }

  // MARK: Keychain (passwords "<vin>_password", Renault session cookies...)

  @objc static func setCryptedData(_ key: String, value: String) -> Bool {
    Keychain.save(key, value: value)
  }

  // nil when the item is missing or empty
  @objc static func getCryptedData(_ key: String) -> String? {
    Keychain.read(key)
  }

  @objc static func clearCryptedData(_ key: String) -> Bool {
    Keychain.delete(key)
  }

  // MARK: Hashing (PKCE code challenge of the Nissan sign-in)

  @objc static func sha256Base64Url(_ value: String) -> String {
    Data(SHA256.hash(data: Data(value.utf8))).base64EncodedString()
      .replacingOccurrences(of: "+", with: "-")
      .replacingOccurrences(of: "/", with: "_")
      .replacingOccurrences(of: "=", with: "")
  }

  // MARK: Widgets

  @objc static func refreshWidgets() {
    WidgetCenter.shared.reloadAllTimelines()
  }

  // several setData calls in a row (account, preferences, images) only reload the widgets once
  private static var pendingReload: DispatchWorkItem?

  private static func scheduleWidgetsReload() {
    DispatchQueue.main.async {
      pendingReload?.cancel()
      let reload = DispatchWorkItem { WidgetCenter.shared.reloadAllTimelines() }
      pendingReload = reload
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.5, execute: reload)
    }
  }

  // MARK: Spotlight and Quick Actions (CarShortcuts)

  // same grouping: the account and the car images usually come one after the other
  private static var pendingShortcutsUpdate: DispatchWorkItem?

  private static func scheduleCarShortcutsUpdate() {
    DispatchQueue.main.async {
      pendingShortcutsUpdate?.cancel()
      let update = DispatchWorkItem { CarShortcuts.update() }
      pendingShortcutsUpdate = update
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.5, execute: update)
    }
  }
}
