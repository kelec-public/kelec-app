import UserAccount from "../../../lib/clients/accounts/userAccount";
import Account from "../../../lib/clients/accounts/account";
import { NissanSession } from "../../../lib/clients/carMakers/nissan/nissanSession";
import { RenaultCredentials } from "../../../lib/clients/carMakers/renaultCredentials";
import { AccountRepository } from "./accountRepository";

/**
 * Actions sur les voitures de l'utilisateur. Chacune modifie le `UserAccount` puis l'enregistre ;
 * c'est à l'appelant de recharger l'utilisateur (`reloadUser`) ensuite.
 *
 * Un VIN est unique dans toute l'app, et chaque VIN a exactement un compte : le VIN suffit à identifier une voiture.
 */
export class GarageService {
    constructor(private readonly user: UserAccount) { }

    hasCar(vin: string): boolean {
        return this.user.getCars().some(account => account.getCar()?.getVin() === vin);
    }

    /**
     * Ajoute une voiture (compte avec sa voiture).
     * Un VIN est unique dans l'app : renvoie false (et n'ajoute rien) si la voiture est déjà dans le garage.
     */
    async addCar(account: Account): Promise<boolean> {
        const vin = account.getCar()?.getVin();
        if (vin === undefined || this.hasCar(vin)) return false;

        this.user.addCar(account);
        await this.save();
        return true;
    }

    /**
     * Range les voitures dans l'ordre des VIN donnés (la première est celle mise en avant dans l'app).
     * Les voitures absentes de la liste gardent leur ordre relatif, après celles listées.
     */
    async reorderCars(vins: string[]): Promise<void> {
        const rank = (account: Account) => {
            const index = vins.indexOf(account.getCar()?.getVin() ?? "");
            return index === -1 ? vins.length : index;
        };
        // tri stable : les voitures non listées restent dans le même ordre
        const sorted = [...this.user.getCars()].sort((a, b) => rank(a) - rank(b));
        this.user.getCars().splice(0, sorted.length, ...sorted);
        await this.save();
    }

    async renameCar(vin: string, name: string): Promise<void> {
        this.user.renameACar(vin, name);
        await this.save();
    }

    /** Enregistre le pays d'immatriculation de la voiture. Renvoie false si la voiture n'est plus dans le garage. */
    async setRegistrationCountry(vin: string, country: string): Promise<boolean> {
        const car = this.user.getCars().find(account => account.getCar()?.getVin() === vin)?.getCar();
        if (!car) return false;

        car.setRegistrationCountry(country);
        await this.save();
        return true;
    }

    /**
     * Retire la voiture du compte. Ses données locales (historique de charge, image, caches…)
     * sont volontairement conservées : elles sont réutilisées si la voiture est réimportée.
     */
    async deleteCar(vin: string): Promise<void> {
        const account = this.user.getCars().find(car => car.getCar()?.getVin() === vin);
        if (!account) return;

        await RenaultCredentials.clearCredentials(account.getEmail());
        await NissanSession.clear(account.getEmail());
        this.user.deleteACar(vin);
        await this.save();
    }

    private save(): Promise<void> {
        return AccountRepository.save(this.user);
    }
}
