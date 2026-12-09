/** Réponse à un formulaire (POST /forms/{key}/responses) : identifiant de question → identifiant du choix. */
interface FormResponseApi {
    answers: Record<string, string>;
    app_version: string;
    platform: string;
    language: string;
}

interface BrandApi {
    display_name: string;
    name: string;
}

interface ModelApi {
    display_name: string;
    name: string;
    engine_type: string;
}

interface BatteryApi {
    size: number;
    max_ac_power: number;
    max_dc_power: number;
}

class KelecApiHandler {
    private readonly baseUrl: string = "https://api.kelec.app/api/v1";

    async getBrands(): Promise<BrandApi[]> {
        const url = `${this.baseUrl}/brands`;
        const response = await fetch(url);
        if (response.status !== 200) {
            throw new Error("Failed to fetch brands");
        }
        const data = await response.json();
        return data.brands.sort((a: BrandApi, b: BrandApi) => a.display_name.localeCompare(b.display_name));
    }

    async getModels(brand: string): Promise<ModelApi[]> {
        const url = `${this.baseUrl}/brands/${brand}/models`;
        const response = await fetch(url);
        if (response.status !== 200) {
            throw new Error("Failed to fetch models");
        }
        const data = await response.json();
        return data.models.sort((a: ModelApi, b: ModelApi) => a.display_name.localeCompare(b.display_name));
    };

    async getBatteries(brand: string, model: string): Promise<BatteryApi[]> {
        const url = `${this.baseUrl}/brands/${brand}/${model}/batteries`;
        const response = await fetch(url);
        if (response.status !== 200) {
            throw new Error("Failed to fetch batteries");
        }
        const data = await response.json();
        return data.batteries.sort((a: BatteryApi, b: BatteryApi) => a.size - b.size);
    }

    async getMessage(version: string, language: string): Promise<string | null> {
        try {
            const url = `${this.baseUrl}/messages/${version}?language=${language}`;

            const response = await fetch(url);

            if (response.status !== 200) {
                throw new Error("Failed to fetch message");
            }

            const data = await response.json();
            return data.message;
        } catch (e) {
            // nothing to do
            return null;
        }

    };

    /** Envoie une réponse à un formulaire actif. Lève une erreur si l'API ne l'enregistre pas (statut autre que 201). */
    async submitFormResponse(formKey: string, response: FormResponseApi): Promise<void> {
        const url = `${this.baseUrl}/forms/${encodeURIComponent(formKey)}/responses`;
        const result = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response),
        });
        if (result.status !== 201) {
            throw new Error("Failed to submit form response");
        }
    }
}

export default KelecApiHandler;
export type { BrandApi, ModelApi, BatteryApi, FormResponseApi };