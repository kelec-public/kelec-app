import { useEffect, useMemo, useState } from "react";
import { MoveDirection } from "../../../lib/clients/accounts/account";
import { moveItem, sameOrder } from "../services/carOrder";
import { GarageCar } from "./useProfileController";

/**
 * Écran « Modifier l'ordre » : ordre en cours de modification, enregistré seulement à la confirmation.
 * Repart de l'ordre du garage à chaque ouverture.
 */
export function useReorderController(cars: GarageCar[], visible: boolean) {
    const [order, setOrder] = useState<GarageCar[]>(cars);

    useEffect(() => {
        if (visible) setOrder(cars);
    }, [visible, cars]);

    const hasChanges = useMemo(() => !sameOrder(order, cars), [order, cars]);

    return {
        order,
        hasChanges,
        move: (index: number, direction: MoveDirection) => setOrder(current => moveItem(current, index, direction)),
        vins: () => order.map(car => car.carModel.getVin()),
    };
}
