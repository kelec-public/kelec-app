import { CarMaker } from "../../../lib/clients/accounts/account";
import { CarDataLoader } from "../types/carLoader";
import NissanAccount from "../../../lib/clients/accounts/nissanAccount";
import { CarLoaderDeps, HyundaiCarLoaderDeps, RenaultCarLoaderDeps } from "../types/carLoaderDeps";
import { DemoCarLoader } from "./carLoaders/demoCarLoader";
import { HyundaiCarLoader } from "./carLoaders/hyundaiCarLoader";
import { NissanCarLoader } from "./carLoaders/nissanCarLoader";
import { RenaultCarLoader } from "./carLoaders/renaultCarLoader";

export function createCarLoader(deps: CarLoaderDeps): CarDataLoader {
    switch (deps.carModel.getCarmaker()) {
        case CarMaker.DEMO:
            return new DemoCarLoader(deps);
        case CarMaker.HYUNDAI:
            return new HyundaiCarLoader(deps as any as HyundaiCarLoaderDeps);
        case CarMaker.NISSAN:
            return new NissanCarLoader(deps as CarLoaderDeps<NissanAccount>);
        case CarMaker.ALPINE:
        case CarMaker.DACIA:
        case CarMaker.RENAULT:
            return new RenaultCarLoader(deps as any as RenaultCarLoaderDeps);
        default:
            throw new Error(`Aucun loader pour le constructeur ${deps.carModel.getCarmaker()}`);
    }
}