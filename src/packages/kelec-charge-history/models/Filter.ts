export enum FilterUnit {
    KWH = 'kWh',
    PERCENTAGE = '%',
    KW = 'kW'
}

export enum FilterName {
    AVERAGE_POWER = 'averagePower',
    ENERGY_RECOVERED = 'energyRecovered',
    PERCENTAGE_RECOVERED = 'percentageRecovered',
    DATE = 'date',
    ONLY_DC = 'showOnlyDcCharges',
    ONLY_AC = 'showOnlyAcCharges',
    ONLY_MERGED = 'showOnlyMergedCharges',
}

export type FilterNumerical = {
    readonly min: number;
    readonly max: number;
    readonly unit: FilterUnit;
}

export type FilterDate = {
    readonly startDate: Date | undefined;
    readonly endDate: Date | undefined;
}

export type FilterSwitch = {
    readonly isActive: boolean;
}

export type Filter = {
    readonly displayName: string;
    readonly filterName: FilterName;
    readonly filterType: FilterNumerical | FilterDate | FilterSwitch
}

/** Valeurs "non bornées" utilisées par les champs numériques. */
export const FILTER_NO_MIN = 0;
export const FILTER_NO_MAX = 9999;

/** Filtres oui / non qui s'excluent : activer l'un retire l'autre (AC et DC ensemble ne garderaient aucune charge). */
const EXCLUSIVE_FILTERS: Partial<Record<FilterName, FilterName>> = {
    [FilterName.ONLY_DC]: FilterName.ONLY_AC,
    [FilterName.ONLY_AC]: FilterName.ONLY_DC,
};

export const getExclusiveFilter = (filterName: FilterName): FilterName | undefined => EXCLUSIVE_FILTERS[filterName];

/** Filtre oui / non (interrupteur), par opposition aux filtres à bornes (numériques, dates). */
export const isSwitchFilter = (filter: Filter): boolean => 'isActive' in filter.filterType;

/** Filtres qui portent sur les charges fusionnées : appliqués après la fusion, les autres avant. */
export const isAfterMergeFilter = (filter: Filter): boolean => filter.filterName === FilterName.ONLY_MERGED;

/** `mergeEnabled` : préférence « fusionner les charges » ; sans elle, le filtre des charges fusionnées n'est pas proposé. */
export const getFiltersAvailable = (mergeEnabled: boolean = true): Filter[] => [
    {
        displayName: 'averagePower',
        filterName: FilterName.AVERAGE_POWER,
        filterType: { min: 0, max: 300, unit: FilterUnit.KW },
    },
    {
        displayName: 'addedKWH',
        filterName: FilterName.ENERGY_RECOVERED,
        filterType: { min: 0, max: 100, unit: FilterUnit.KWH },
    },
    {
        displayName: 'addedPercentage',
        filterName: FilterName.PERCENTAGE_RECOVERED,
        filterType: { min: 0, max: 100, unit: FilterUnit.PERCENTAGE },
    },
    {
        displayName: 'date',
        filterName: FilterName.DATE,
        filterType: { startDate: new Date(), endDate: new Date() },
    },
    {
        displayName: 'showOnlyDcCharges',
        filterName: FilterName.ONLY_DC,
        filterType: { isActive: false },
    },
    {
        displayName: 'showOnlyAcCharges',
        filterName: FilterName.ONLY_AC,
        filterType: { isActive: false },
    },
    ...(mergeEnabled ? [{
        displayName: 'showOnlyMergedCharges',
        filterName: FilterName.ONLY_MERGED,
        filterType: { isActive: false },
    }] : []),
];
