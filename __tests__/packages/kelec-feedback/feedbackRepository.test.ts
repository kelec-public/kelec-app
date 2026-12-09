import AsyncStorage from "@react-native-async-storage/async-storage";
import { CHARGES_HISTORY_FEEDBACK, FeedbackForm } from "../../../src/packages/kelec-feedback/models/FeedbackForm";
import { FeedbackRepository, shouldAskFeedback } from "../../../src/packages/kelec-feedback/services/feedbackRepository";

const otherForm: FeedbackForm = { ...CHARGES_HISTORY_FEEDBACK, key: 'other-form', afterOpenings: 3 };

beforeEach(async () => {
    await AsyncStorage.clear();
});

test('rien d\'enregistré : aucune ouverture, pas encore répondu', async () => {
    expect(await FeedbackRepository.get(CHARGES_HISTORY_FEEDBACK)).toEqual({ openings: 0, done: false });
});

test('un suivi par formulaire, sous feedback/<clé>', async () => {
    await FeedbackRepository.save(CHARGES_HISTORY_FEEDBACK, { openings: 4, done: true });
    expect(await AsyncStorage.getItem('feedback/new-charge-interface')).toBe(JSON.stringify({ openings: 4, done: true }));
    expect(await FeedbackRepository.get(otherForm)).toEqual({ openings: 0, done: false });
});

test('question posée à partir de afterOpenings, tant qu\'elle n\'a pas été traitée', () => {
    expect(shouldAskFeedback(otherForm, { openings: 2, done: false })).toBe(false);
    expect(shouldAskFeedback(otherForm, { openings: 3, done: false })).toBe(true);
    expect(shouldAskFeedback(otherForm, { openings: 8, done: false })).toBe(true);
    expect(shouldAskFeedback(otherForm, { openings: 8, done: true })).toBe(false);
});
