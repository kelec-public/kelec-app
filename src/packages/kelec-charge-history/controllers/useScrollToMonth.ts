import { RefObject, useCallback, useEffect, useRef } from "react";
import { FlatList } from "react-native";
import { ChargeMonth } from "../models/ChargeMonth";

/** Nouvelles tentatives quand le mois n'est pas encore rendu par la FlatList (au-delà, on abandonne). */
const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 150;

/**
 * Fait défiler la liste des mois jusqu'au mois demandé (`focusRequest`), une fois par demande.
 * Le mois peut arriver après la demande (pagination) : on attend qu'il soit dans `months`.
 * La FlatList ne connaît pas la hauteur des mois pas encore rendus : `onScrollToIndexFailed` défile
 * vers une position estimée (ce qui les rend), puis réessaie.
 */
export function useScrollToMonth(
    listRef: RefObject<FlatList<ChargeMonth> | null>,
    months: ChargeMonth[],
    focusRequest: { monthYear: string } | null,
) {
    const handledRequest = useRef<object | null>(null);
    const retries = useRef(0);

    useEffect(() => {
        if (focusRequest === null || handledRequest.current === focusRequest) return;
        const index = months.findIndex(month => month.monthYear === focusRequest.monthYear);
        if (index === -1) return; // pas encore chargé : on réessaiera quand `months` changera

        handledRequest.current = focusRequest;
        retries.current = 0;
        // après le rendu des mois repliés / dépliés
        requestAnimationFrame(() => listRef.current?.scrollToIndex({ index, animated: true }));
    }, [focusRequest, months, listRef]);

    return useCallback((info: { index: number; averageItemLength: number }) => {
        if (retries.current >= MAX_RETRIES) return;
        retries.current++;
        listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
        setTimeout(() => listRef.current?.scrollToIndex({ index: info.index, animated: true }), RETRY_DELAY_MS);
    }, [listRef]);
}
