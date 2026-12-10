package com.kelec.bridge

import com.facebook.react.bridge.ReactApplicationContext
import com.kelec.specs.NativeLanguageSpec

/** Langue du téléphone, lue de façon synchrone par languageHandler (Turbo Module, spec : src/specs/NativeLanguage.ts). */
class NativeLanguage(reactContext: ReactApplicationContext) : NativeLanguageSpec(reactContext) {
    override fun getLanguage(): String = reactApplicationContext.resources.configuration.locales[0].language
}
