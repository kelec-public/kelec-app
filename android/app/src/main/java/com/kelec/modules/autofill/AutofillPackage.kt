package com.kelec.modules.autofill

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.kelec.specs.NativeAutofillModuleSpec

/** Turbo Module de l'autoremplissage du formulaire de connexion. */
class AutofillPackage : BaseReactPackage() {

    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
        if (name == NativeAutofillModuleSpec.NAME) AutofillModule(reactContext) else null

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
        mapOf(
            NativeAutofillModuleSpec.NAME to ReactModuleInfo(
                NativeAutofillModuleSpec.NAME,
                AutofillModule::class.java.name,
                false, // canOverrideExistingModule
                false, // needsEagerInit
                false, // isCxxModule
                true, // isTurboModule
            ),
        )
    }
}
