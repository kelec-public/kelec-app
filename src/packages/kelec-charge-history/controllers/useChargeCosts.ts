import { useMemo } from "react";
import { findProfile, formatPrice, hasAnyTariff, profileTariffs, TariffSettings } from "../../kelec-charge-cost";
import ChargeCostOverrides from "../models/ChargeCostOverrides";
import { ChargeCosts } from "../models/ChargeCosts";
import ChargeProfileAssignments from "../models/ChargeProfileAssignments";
import { chargeCost, hasManualCost } from "../services/chargeCost";

/**
 * Coût des charges avec les tarifs du profil de recharge de chaque charge (et les pertes à la recharge) et les prix saisis à la main.
 * `null` tant que les tarifs ne sont pas lus, ou s'il n'y a ni tarif ni prix saisi.
 */
export function useChargeCosts(
    settings: TariffSettings | null,
    overrides: ChargeCostOverrides,
    assignments: ChargeProfileAssignments,
): ChargeCosts | null {
    return useMemo(() => {
        if (!settings || (!hasAnyTariff(settings.profiles) && overrides.isEmpty())) return null;
        const tariffsOf = (charge: Parameters<ChargeCosts['costOf']>[0]) =>
            profileTariffs(findProfile(settings.profiles, assignments.get(charge)));
        return {
            currency: settings.currency,
            costOf: charge => chargeCost(charge, tariffsOf, overrides, settings.chargingLoss),
            isManual: charge => hasManualCost(charge, overrides),
            format: amount => formatPrice(amount, settings.currency),
        };
    }, [settings, overrides, assignments]);
}
