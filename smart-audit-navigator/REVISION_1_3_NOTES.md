# Smart Audit Navigator 1.3.0 Revision Notes

## Assessment questionnaire

- Replaced the questionnaire’s generic page table of contents with one hierarchical assessment question navigator.
- Added 280px expanded and 58px collapsed desktop states, sticky positioning, Local Storage persistence, and a mobile drawer.
- Added expandable categories with progress, category score, priority, and category-specific accent colors.
- Added per-question completion, score, evidence, transcript, and skipped indicators.
- Added stable deep-linking through `#/assessment/:id?question=<code-or-id>`.
- Added previous, next, save-and-continue, and first-incomplete navigation using the actual configured question count.
- Kept transcription active while moving between questions and persisted source question code/title on transcript segments.

## Question scorecards and administration

- Added collapsible one-active-question scorecards.
- Added rating-specific criteria, discussion prompts, Current State Observation, evidence, notes, follow-ups, skip reasons, transcript linkage, architecture context, and local assistant actions.
- Added canonical category/question numbering with Cybersecurity as category 7 and WEF Assessment as category 8.
- Preserved saved question codes during compatibility migration.
- Extended Admin question configuration with titles, full text, prompts, five score criteria, evidence guidance, architecture tags, kind/status, ordering, duplication, reset, and scorecard preview.

## Client architecture context

- Added reusable client/site architecture profiles across nine architecture layers.
- Added current/target-state elements, lifecycle, criticality, ownership, hosting, data, dependencies, constraints, risks, and notes.
- Added lightweight layered HTML/SVG visualization with reference overlay, relationship lines, and filters.
- Added configurable neutral reference architecture templates for Schneider Electric, Client, and Custom providers.
- Added assessment architecture mapping with alignment state, evidence, business/technical/Cybersecurity impact, target-state direction, source question, transcript links, and review status.
- Added architecture capture to Discovery Workshop and promotion into a reusable client profile.
- Routed architecture gaps through Findings Review before Results, Roadmap, Gantt, and Report.

## Manager commercial experience

- Replaced the previous commercial visualization in the Manager hero with a Commercial Matrix and Commercial Value Flow.
- Added cumulative Submitted, Transferred, and Translated stage aggregation without duplicate stage counting.
- Added AED compact formatting and date/stage validation.
- Added click-through from matrix rows/cells to filtered Engagement card lists.
- Added commercial detail entry in New Assessment and existing Engagements.
- Removed Manager Decision Queue and Manager Action Card sections.
- Removed offer conversion, pending customer inputs, and reports/handovers from Executive Attention.
- Kept Executive Attention focused on maturity, high-priority gaps, sector intelligence, Cybersecurity, urgent discovery, and architecture concerns.

## Search

- Indexed question codes, score criteria, prompts, observations, evidence, notes, follow-ups, skip reasons, and transcripts.
- Indexed architecture profiles, elements, interfaces/data flows, reference capabilities, mappings, and gaps.
- Indexed commercial stages, offer titles, AED values, sector, focus, dates, and consultants.
- Added question-code matching and AED threshold interpretation for searches such as `translated opportunities above AED 1M`.

## Persistence and compatibility

- Added Local Storage keys for architecture profiles, reference architectures, architecture mappings, and commercial records.
- Incremented the local schema version to 5.
- Preserved prior assessment/workshop IDs and legacy question snapshots.
- Continued ENC/OPG/EC migration to E&C without deleting records.

## Constraints retained

- Frontend-only architecture
- No real AI API calls
- No hardcoded API keys
- No confidential Schneider Electric architecture content
- Lumina / World Economic Forum source terminology
- Local transcription and Local Storage persistence
