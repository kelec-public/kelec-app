package com.kelec.modules.autofill

import android.view.View
import android.view.autofill.AutofillManager
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.UIManagerHelper
import com.kelec.specs.NativeAutofillModuleSpec

/** Autoremplissage du formulaire de connexion (Turbo Module, spec : src/specs/NativeAutofillModule.ts). */
class AutofillModule(reactContext: ReactApplicationContext) : NativeAutofillModuleSpec(reactContext) {

    // `tag` : findNodeHandle du champ (un nombre JS, donc un Double)
    override fun notifyViewEntered(tag: Double) {
        val reactTag = tag.toInt()
        reactApplicationContext.currentActivity?.runOnUiThread {
            val uiManager = UIManagerHelper.getUIManagerForReactTag(reactApplicationContext, reactTag)
            val view = uiManager?.resolveView(reactTag) ?: return@runOnUiThread

            if (!view.isAttachedToWindow) {
                view.addOnAttachStateChangeListener(object : View.OnAttachStateChangeListener {
                    override fun onViewAttachedToWindow(v: View) {
                        v.removeOnAttachStateChangeListener(this)
                        autofillManager()?.notifyViewEntered(v)
                    }
                    override fun onViewDetachedFromWindow(v: View) {}
                })
                return@runOnUiThread
            }

            autofillManager()?.notifyViewEntered(view)
        }
    }

    override fun commit() {
        reactApplicationContext.currentActivity?.runOnUiThread { autofillManager()?.commit() }
    }

    override fun cancel() {
        reactApplicationContext.currentActivity?.runOnUiThread { autofillManager()?.cancel() }
    }

    private fun autofillManager(): AutofillManager? =
        reactApplicationContext.currentActivity?.getSystemService(AutofillManager::class.java)
}
