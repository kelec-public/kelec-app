package com.kelec.bridge

import android.os.Handler
import android.os.Looper
import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.kelec.KelecMainWIdget
import com.kelec.shared.SecureStore
import com.kelec.shared.SharedStore
import com.kelec.shared.StorageKey
import com.kelec.shortcuts.CarShortcuts
import com.kelec.specs.NativeRNSharedWidgetSpec
import java.security.MessageDigest

/**
 * Turbo Module du stockage partagé avec le widget (spec : src/specs/NativeRNSharedWidget.ts). Même nom et mêmes méthodes
 * que le module iOS (ios/Kelec/RNSharedWidgetModule.mm) : côté JS, tout passe par src/lib/storage/sharedPlatformsData.tsx.
 */
class RNSharedWidget(reactContext: ReactApplicationContext) : NativeRNSharedWidgetSpec(reactContext) {
    private val sharedStore = SharedStore(reactContext)
    private val secureStore = SecureStore(reactContext)
    private val handler = Handler(Looper.getMainLooper())
    private val reloadWidgets = Runnable { KelecMainWIdget.requestUpdate(reactApplicationContext) }
    private val updateShortcuts = Runnable { CarShortcuts.update(reactApplicationContext) }

    /** Une série d'écritures (compte, préférences) ne recharge le widget qu'une fois, après 0,5 s. */
    override fun setData(key: String, value: String, promise: Promise) {
        sharedStore.putString(key, value)
        handler.removeCallbacks(reloadWidgets)
        handler.postDelayed(reloadWidgets, RELOAD_DELAY_MS)
        // raccourcis des voitures (CarShortcuts) : regroupés de la même façon
        if (key == StorageKey.ACCOUNT) {
            handler.removeCallbacks(updateShortcuts)
            handler.postDelayed(updateShortcuts, RELOAD_DELAY_MS)
        }
        promise.resolve(null)
    }

    /** null si la clé n'existe pas. */
    override fun getData(key: String, promise: Promise) {
        promise.resolve(sharedStore.getString(key))
    }

    override fun setCryptedData(key: String, value: String, promise: Promise) {
        try {
            secureStore.set(key, value)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("SET_ERROR", e.message, e)
        }
    }

    /** null si la clé est absente ou illisible. */
    override fun getCryptedData(key: String, promise: Promise) {
        promise.resolve(secureStore.get(key))
    }

    override fun clearCryptedData(key: String, promise: Promise) {
        try {
            secureStore.remove(key)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("CLEAR_ERROR", e.message, e)
        }
    }

    override fun refreshWidgets(promise: Promise) {
        KelecMainWIdget.requestUpdate(reactApplicationContext)
        promise.resolve(null)
    }

    override fun sha256Base64Url(value: String): String =
        Base64.encodeToString(
            MessageDigest.getInstance("SHA-256").digest(value.toByteArray(Charsets.UTF_8)),
            Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP,
        )

    private companion object {
        const val RELOAD_DELAY_MS = 500L
    }
}
