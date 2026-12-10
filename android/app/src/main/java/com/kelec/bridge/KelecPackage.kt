package com.kelec.bridge

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.kelec.specs.NativeLanguageSpec
import com.kelec.specs.NativeOpenCarRequestsSpec
import com.kelec.specs.NativeRNSharedWidgetSpec
import com.kelec.specs.NativeWearSyncSpec

/**
 * Turbo Modules de l'app (hors autofill) : stockage partagé, langue du téléphone, synchro de la montre Wear OS,
 * voiture à ouvrir (raccourcis et widgets). Specs : src/specs, `codegenConfig` de package.json.
 */
class KelecPackage : BaseReactPackage() {

    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
        when (name) {
            NativeRNSharedWidgetSpec.NAME -> RNSharedWidget(reactContext)
            NativeLanguageSpec.NAME -> NativeLanguage(reactContext)
            NativeWearSyncSpec.NAME -> WearSync(reactContext)
            NativeOpenCarRequestsSpec.NAME -> OpenCarRequests(reactContext)
            else -> null
        }

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
        listOf(
            NativeRNSharedWidgetSpec.NAME to RNSharedWidget::class.java,
            NativeLanguageSpec.NAME to NativeLanguage::class.java,
            NativeWearSyncSpec.NAME to WearSync::class.java,
            NativeOpenCarRequestsSpec.NAME to OpenCarRequests::class.java,
        ).associate { (name, moduleClass) ->
            name to ReactModuleInfo(
                name,
                moduleClass.name,
                false, // canOverrideExistingModule
                false, // needsEagerInit
                false, // isCxxModule
                true, // isTurboModule
            )
        }
    }
}
