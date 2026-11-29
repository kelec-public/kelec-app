import Account from "./account";

export interface UserAccountInterface {
    cars: Account[];
}

class UserAccount implements UserAccountInterface {
    constructor(public cars: Account[]) {
        this.cars = cars;
    }

    addCar(car: Account): void {
        this.cars.push(car);
    }

    getCars(): Account[] {
        return this.cars;
    }

    deleteACar = (vin: string) => {
        const index = this.cars.findIndex(car => car.car?.getVin() === vin);
        if (index > -1) {
            this.cars.splice(index, 1);
        }
    }

    renameACar = (vin: string, newName: string) => {
        const index = this.cars.findIndex(car => car.car?.getVin() === vin);
        if (index > -1) {
            this.cars[index].car?.setModel(newName);

        }
    }

}

export default UserAccount;