import { Platform, Share } from "react-native";
import { DocumentDirectoryPath, writeFile } from "react-native-fs";
import ShareThirdPart from 'react-native-share';
import XLSX from 'xlsx';
import Charge from "../models/Charge";
import { ChargeCosts } from "../models/ChargeCosts";
import ChargeEdits, { correctedFields } from "../models/ChargeEdits";

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * Une ligne par charge, dates converties en heure locale.
 * Une charge fusionnée donne une seule ligne : le détail des sous-charges est remplacé par leur nombre.
 * Avec des tarifs, les colonnes `cost`, `currency` et `isManualCost` sont ajoutées avant les colonnes de fusion.
 * Avec des corrections saisies à la main (`edits`), les valeurs exportées sont les valeurs corrigées, et `editedFields`
 * liste les champs corrigés (séparés par des virgules), pour que l'import les reprenne comme corrections.
 * `currentType` (AC / DC) n'est écrit que s'il a été choisi à la main.
 */
export const toRows = (charges: Charge[], costs: ChargeCosts | null = null, edits: ChargeEdits | null = null) => charges.map(charge => {
    // Les colonnes de fusion sont retirées puis ajoutées ensemble en fin de ligne.
    const { isAMergeCharge, subCharges, currentType, ...fields } = charge;
    // une ligne fusionnée n'est pas reprise comme correction à l'import : ses sous-charges ne sont pas dans le fichier
    const correction = edits && !isAMergeCharge ? edits.get(charge) : null;
    const cost = costs?.costOf(charge) ?? null;
    return {
        ...fields,
        chargeStartDate: charge.getStartDate().toLocaleString(),
        chargeEndDate: charge.getEndDate().toLocaleString(),
        // coût (arrondi au centime) et devise : seulement si des tarifs sont définis
        ...(costs && {
            cost: cost === null ? undefined : Math.round(cost * 100) / 100,
            currency: costs.currency,
            isManualCost: costs.isManual(charge),
        }),
        ...(currentType && { currentType }),
        ...(edits && !edits.isEmpty() && { editedFields: correction ? correctedFields(correction).join(',') : '' }),
        isAMergeCharge: isAMergeCharge ?? false,
        subChargesCount: subCharges.length,
    };
});

const buildWorkbook = (charges: Charge[], costs: ChargeCosts | null, edits: ChargeEdits | null): string => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(toRows(charges, costs, edits)), "Charges");
    return XLSX.write(wb, { type: 'binary', bookType: "xlsx" });
};

/** Génère un fichier xlsx des charges (dans l'ordre donné) et ouvre la feuille de partage. */
export async function exportCharges(charges: Charge[], costs: ChargeCosts | null = null, edits: ChargeEdits | null = null): Promise<void> {
    const path = `${DocumentDirectoryPath}/export${Date.now()}.xlsx`;
    try {
        await writeFile(path, buildWorkbook(charges, costs, edits), 'ascii');
    } catch (error) {
        console.log('error', error);
        return;
    }

    // La feuille de partage n'est pas attendue : fermer sans partager la fait rejeter.
    const url = `file://${path}`;
    const sharing = Platform.OS === 'ios'
        ? Share.share({ url })
        : ShareThirdPart.open({ title: 'Share Excel File', url, type: XLSX_MIME });
    sharing?.catch(err => err && console.log(err));
}
