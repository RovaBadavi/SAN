# Smart Audit Navigator 1.1.0 Compatibility Notes

This release retains the startup and build corrections from 1.0.1 and adds the 1.1.0 dashboard/action/focus revision.

## Browser timer build correction

`src/lib/utils.ts` stores the debounce handle as a browser timer number:

```ts
let timer: number | undefined;
```

`tsconfig.app.json` scopes application ambient types to `vite/client`, preventing Node's `Timeout` type from being selected for `window.setTimeout`.

## Non-destructive Local Storage compatibility

The compatibility layer:

- Normalizes earlier assessments, Discovery Workshops, transcripts, CPG configuration, Discovery Workshop defaults, and question-bank shapes.
- Preserves record IDs and removes duplicate IDs without deleting valid user records.
- Migrates earlier fourth-sector values to E&C.
- Migrates older focus fields, including `subSegment`, `cpgSubSegment`, `focus`, and legacy `segment` values when a separate sector field is present.
- Maps older fields such as `assessmentMode`, `agendaTopics`, `brainstormingNotes`, `customerPriorities`, nested `findingsReview`, and transcript links.
- Preserves unreadable raw values under `sanRecoveryBackup`.
- Shows a non-destructive repair screen if an unexpected record still prevents rendering.

## Correct command order

```bash
npm install
npm run check
npm run build
npm run dev
```

Use `npm run preview` only after `npm run build`, because preview serves the generated `dist` directory.
