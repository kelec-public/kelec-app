package com.kelec.bridge

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.kelec.specs.NativeOpenCarRequestsSpec

/**
 * Turbo Module (src/specs/NativeOpenCarRequests.ts, src/packages/kelec-car-shortcuts) : la voiture à afficher, demandée
 * par un raccourci ou un widget. Même nom, mêmes méthodes et même évènement que le module iOS
 * (ios/Kelec/OpenCarRequestsModule.mm). La demande attend que l'app RN la lise (elle n'est pas forcément démarrée),
 * et l'évènement `onOpenCarRequested` la prévient qu'une demande est arrivée.
 */
class OpenCarRequests(reactContext: ReactApplicationContext) : NativeOpenCarRequestsSpec(reactContext) {

    private val onRequest: () -> Unit = { emitOnOpenCarRequested() }

    override fun initialize() {
        super.initialize()
        setListener(onRequest)
    }

    override fun invalidate() {
        clearListener(onRequest)
        super.invalidate()
    }

    /** Le VIN de la dernière demande, null s'il n'y en a pas ; une demande n'est lue qu'une fois. */
    override fun consume(promise: Promise) {
        promise.resolve(takePending())
    }

    companion object {
        private var pendingVin: String? = null
        private var listener: (() -> Unit)? = null

        @Synchronized
        fun request(vin: String) {
            pendingVin = vin
            listener?.invoke()
        }

        @Synchronized
        private fun takePending(): String? = pendingVin.also { pendingVin = null }

        @Synchronized
        private fun setListener(newListener: () -> Unit) {
            listener = newListener
        }

        /** Seulement si c'est encore le sien : un nouveau module a pu le remplacer (rechargement de l'app RN). */
        @Synchronized
        private fun clearListener(oldListener: () -> Unit) {
            if (listener === oldListener) listener = null
        }
    }
}
