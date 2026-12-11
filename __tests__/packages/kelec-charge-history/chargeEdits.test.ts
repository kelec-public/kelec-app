import XLSX from 'xlsx';
import Charge from "../../../src/packages/kelec-charge-history/models/Charge";
import ChargeEdits, { applyCorrection } from "../../../src/packages/kelec-charge-history/models/ChargeEdits";
import { correctionFromDraft, draftFrom } from "../../../src/packages/kelec-charge-history/services/chargeEditDraft";
import { toRows } from "../../../src/packages/kelec-charge-history/services/chargesExport";
import { mergeCharges } from "../../../src/packages/kelec-charge-history/services/chargeMonths";
import { buildImportPreview } from "../../../src/packages/kelec-charge-import/services/importPreview";
import { readSpreadsheetRows } from "../../../src/packages/kelec-charge-import/services/readSpreadsheet";

// 10:00 → 12:00, 20 % → 60 %, 20 kWh : 10 kW de moyenne (AC sous le seuil de 26 kW)
const charge = (start = '2024-05-01T10:00:00Z', end = '2024-05-01T12:00:00Z') =>
    new Charge(start, end, 120, 20, 60, 20, 'ok', false, [], 1000);

describe('ChargeEdits', () => {
    test('a correction is found by the start of the charge, 5 seconds apart', () => {
        const edits = new ChargeEdits().with(charge(), { chargeEndBatteryLevel: 80 });
        expect(edits.get(charge('2024-05-01T10:00:04Z'))).toEqual({ chargeEndBatteryLevel: 80 });
        expect(edits.get(charge('2024-05-01T10:00:10Z'))).toBeNull();
    });

    test('a correction without any field removes the charge from the corrections', () => {
        const edits = new ChargeEdits().with(charge(), { chargeEndBatteryLevel: 80 }).with(charge(), {});
        expect(edits.isEmpty()).toBe(true);
    });

    test('applying a correction: new end recomputes the duration, mileage is no longer inaccurate, the type is forced', () => {
        const original = charge();
        original.inaccurateMileage = true;
        const corrected = applyCorrection(original, {
            chargeEndDate: '2024-05-01T13:30:00Z', mileageAtStart: 1200, currentType: 'DC', chargeEnergyRecovered: 35,
        });
        expect(corrected.getDurationInMinutes()).toBe(210);
        expect(corrected.getIsInaccurateMileage()).toBe(false);
        expect(corrected.getMileageAtStart()).toBe(1200);
        expect(corrected.isDCCharge()).toBe(true);
        expect(corrected.isDCByPower()).toBe(false);
        // la charge d'origine n'est pas modifiée, le début non plus
        expect(original.getDurationInMinutes()).toBe(120);
        expect(corrected.chargeStartDate).toBe(original.chargeStartDate);
    });

    test('a charge detected as DC can be forced to AC', () => {
        const fast = new Charge('2024-05-01T10:00:00Z', '2024-05-01T10:30:00Z', 30, 20, 80, 40);
        expect(fast.isDCCharge()).toBe(true);
        expect(applyCorrection(fast, { currentType: 'AC' }).isDCCharge()).toBe(false);
    });

    test('a merged charge is edited if one of its sub-charges is', () => {
        const first = charge();
        const second = new Charge('2024-05-01T12:30:00Z', '2024-05-01T13:00:00Z', 30, 60, 70, 5);
        const [merged] = mergeCharges([first, second]);
        expect(new ChargeEdits().with(second, { chargeEnergyRecovered: 6 }).isEdited(merged)).toBe(true);
        expect(new ChargeEdits().isEdited(merged)).toBe(false);
    });
});

describe('edit draft', () => {
    test('only the fields that differ from the stored charge are kept', () => {
        const stored = charge();
        const draft = { ...draftFrom(stored, false), endLevel: '75', energy: '20' };
        expect(correctionFromDraft(stored, draft, false)).toEqual({ chargeEndBatteryLevel: 75 });
    });

    test('invalid values and an end before the start are refused', () => {
        const stored = charge();
        expect(correctionFromDraft(stored, { ...draftFrom(stored, false), startLevel: '101' }, false)).toBe('invalidValues');
        expect(correctionFromDraft(stored, { ...draftFrom(stored, false), energy: 'abc' }, false)).toBe('invalidValues');
        expect(correctionFromDraft(stored, { ...draftFrom(stored, false), endDate: new Date('2024-05-01T09:00:00Z') }, false)).toBe('endBeforeStart');
    });

    test('the mileage is entered in miles and stored in km', () => {
        const stored = charge();
        const draft = draftFrom(stored, true);
        expect(draft.mileage).toBe('621');
        // inchangé (arrondi de l'affichage) : pas de correction
        expect(correctionFromDraft(stored, draft, true)).toEqual({});
        expect(correctionFromDraft(stored, { ...draft, mileage: '700' }, true)).toEqual({ mileageAtStart: 1127 });
    });
});

describe('export and import of the corrections', () => {
    test('the corrected values are exported with the list of corrected fields, then imported as corrections', () => {
        const stored = charge();
        const edits = new ChargeEdits().with(stored, { chargeEndBatteryLevel: 80, currentType: 'DC' });
        const rows = toRows(edits.applyTo([stored]), null, edits);
        expect(rows[0]).toMatchObject({ chargeEndBatteryLevel: 80, currentType: 'DC', editedFields: 'chargeEndBatteryLevel,currentType' });

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), "Charges");
        const file = readSpreadsheetRows(XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' }));
        // réinstallation : la charge est déjà là (données de la voiture), sans correction
        const preview = buildImportPreview(file, [stored]);
        expect(preview.newCharges).toHaveLength(0);
        expect(preview.corrections).toHaveLength(1);
        expect(preview.corrections[0].correction).toEqual({ chargeEndBatteryLevel: 80, currentType: 'DC' });
        // le type forcé n'est jamais lu dans la charge elle-même
        expect(buildImportPreview(file, []).newCharges[0].currentType).toBeUndefined();
    });

    test('a charge that already has a correction keeps it', () => {
        const stored = charge();
        const edits = new ChargeEdits().with(stored, { chargeEndBatteryLevel: 80 });
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(toRows(edits.applyTo([stored]), null, edits)), "Charges");
        const file = readSpreadsheetRows(XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' }));
        expect(buildImportPreview(file, [stored], undefined, undefined, () => true).corrections).toHaveLength(0);
    });

    test('without any correction, the export has no new column', () => {
        expect(Object.keys(toRows([charge()], null, new ChargeEdits())[0])).not.toContain('editedFields');
        expect(Object.keys(toRows([charge()])[0])).not.toContain('currentType');
    });
});
