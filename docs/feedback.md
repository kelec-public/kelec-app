# Package `kelec-feedback`

Questions posées à l'utilisateur dans l'app, dont les réponses partent sur l'API Kelec (`/forms`).
Package de **domaine partagé** : les autres packages n'utilisent que son `index.ts`.

## Structure

```
kelec-feedback/
├── models/FeedbackForm.ts          Type d'un formulaire codé en dur + les formulaires (CHARGES_HISTORY_FEEDBACK)
├── services/
│   ├── feedbackRepository.ts       Suivi { openings, done } d'un formulaire (AsyncStorage), règle « faut-il poser la question »
│   └── feedbackSender.ts           Envoi de la réponse (KelecApiHandler.submitFormResponse)
├── controllers/useFeedbackPrompt.ts  Compte les ouvertures, ouvre la fenêtre au seuil, enregistre et envoie la réponse
├── views/
│   ├── FeedbackDialog.tsx          La fenêtre (Dialog de kelec-model, comme renommer une voiture) : question + un bouton par choix
│   └── FeedbackPrompt.tsx          Hook + fenêtre, à poser dans un écran
└── index.ts                        FeedbackPrompt, CHARGES_HISTORY_FEEDBACK, types
```

## Utilisation

```tsx
import { CHARGES_HISTORY_FEEDBACK, FeedbackPrompt } from "../../kelec-feedback";

<FeedbackPrompt form={CHARGES_HISTORY_FEEDBACK} />
```

Chaque montage de `FeedbackPrompt` compte une ouverture de l'écran.

| Formulaire | Clé API | Écran | Après |
|---|---|---|---|
| `CHARGES_HISTORY_FEEDBACK` | `new-charge-interface` | Historique des charges (`ChargesHistoryView`) | 10 ouvertures |

## Ajouter une question

1. Créer le formulaire dans l'admin Kelec (question à choix unique, `radio`), puis relire ses identifiants avec `GET https://api.kelec.app/api/v1/forms`.
2. Le déclarer dans `models/FeedbackForm.ts` et l'exporter dans `index.ts`. Ses libellés sont des **clés de traduction** (à signaler pour la traduction).
3. Poser `<FeedbackPrompt form={…} />` dans l'écran.

Seules les questions à choix unique sont gérées (pas `checkbox` ni `text`).

## Règles

- La question est posée à partir de l'ouverture `afterOpenings`, tant que l'utilisateur n'a pas répondu.
- Fermer sans répondre (croix, toucher en dehors) la repropose à l'ouverture suivante.
- Une réponse est notée comme faite **avant** l'envoi : un échec n'est pas réessayé et la question n'est plus posée.
- L'envoi : `POST /forms/{key}/responses` avec `{ answers: { <fieldId>: <id du choix> }, app_version, platform, language }`.
  L'API ne compte que la première réponse de chaque IP.
- Les identifiants (`key`, `fieldId`, `choices[].id`) doivent rester ceux de l'API : les réponses y renvoient.

## Stockage

| Clé | Contenu |
|---|---|
| `feedback/<clé du formulaire>` | `{ openings, done }` (global, pas par voiture). À ne pas renommer. |

## Tests

- `__tests__/packages/kelec-feedback/feedbackRepository.test.ts` : suivi par formulaire, seuil.
- `__tests__/packages/kelec-feedback/ChargesHistoryFeedback.test.tsx` : la question de l'historique, de bout en bout
  (`fetch` simulé ; le client Kelec, mocké dans `jest.setup.js`, y est remplacé par le vrai).
