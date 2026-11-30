enum HVACStatusEnum {
    ON = 'on',
    OFF = 'off',
}

/**
 * Action qui arrête la climatisation. Selon le modèle, l'API attend « stop » ou « cancel »
 * sur le même endpoint que le lancement (voir renault-api, `set_ac_stop`).
 */
enum HvacStopAction {
    STOP = 'stop',
    CANCEL = 'cancel',
}

/**
 * Mise en pause ou reprise d'une charge en cours (endpoint `kcm` `charge/pause-resume`).
 * Seuls certains modèles l'acceptent (voir renault-api, `XBG1VE` : Dacia Spring 1re génération).
 */
enum ChargePauseResumeAction {
    PAUSE = 'pause',
    RESUME = 'resume',
}

export { HVACStatusEnum, HvacStopAction, ChargePauseResumeAction };