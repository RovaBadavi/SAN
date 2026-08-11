# Smart Audit Navigator 1.1.0 Revision Notes

## Implemented revision scope

### Role-specific compact heroes

- Manager: **Manager Portfolio Command Center** with portfolio movement, status distribution, risk/attention preview, offer conversion, and executive insight.
- Consultant: **Consultant Delivery Workspace** with distinct **Client Insights**, **Key Clients**, and **Opportunities** panels.
- Admin: **Admin Configuration Center** with question coverage, focus configuration, framework/default controls, appearance, and search-index health.
- Heroes use compact padding and content-led grids rather than tall fixed-height presentation space.

### Manager information architecture

Manager content now appears in this sequence:

1. Manager role-specific hero
2. Executive Attention Items
3. Operational Portfolio View
4. Manager Decision Queue / Action Cards
5. Manager Analytics Dashboard
6. Sector vs Industry Analytics
7. Recent Executive Reports / Handovers

### All-sector focus model

- One **Sector Focus / Sub-segment** selector is used after sector selection.
- MMM, Water, CPG, and E&C each have eight configured focus values.
- Focus is optional, persisted locally, migrated from earlier fields, and included in engagement cards, reports, maps, action results, search, and analytics.
- Admin supports focus-specific questions with sector/category and default fallbacks.
- Saved assessments preserve the exact question snapshot used at creation.

### Map reliability

- The Consultant map owns a visible `h-[400px] min-h-[400px]` surface.
- An inline SVG map remains rendered beneath the optional Google layer.
- Google Maps uses only `VITE_GOOGLE_MAPS_API_KEY`.
- Loading and failure states retain the visible static map.
- Markers are small, status/sector-coded, and expose regional engagement context.
- An empty-data overlay is shown without removing the map.

### Actionable decision support

- Added `src/services/actionService.ts` with six Manager and six Consultant action definitions.
- Added consistent `#/actions/:actionId` routing.
- Added `ActionClientList.tsx` with search, sector, region, and status filters.
- Results use compact cards with a traceable match reason, priority, score/maturity where applicable, focus, owner, latest date, gap, and engagement CTA.
- Empty results provide a relevant next action.

### Priority language and visual system

- Added shared `formatPriorityLabel()` behavior.
- User-facing output consistently uses **High priority**, **Medium priority**, and **Low priority**.
- Role colors, tinted surfaces, gradient headers, status bands, priority indicators, and chart colors reduce all-white repetition while preserving an enterprise visual tone.

### Search integration

The local index now includes:

- Action definitions and matched action-result context
- Low maturity, priority-gap, pending-input, report, workshop, transcript, and discovery-opportunity match labels
- All 32 sector focus/sub-segment values
- Focus-specific Admin questions
- Saved engagement focus values

### Compatibility and constraints

- Frontend-only; no server or database code.
- No real AI API calls.
- No hardcoded Google Maps or industry-source key.
- Engagement data remains in Local Storage.
- Lumina / World Economic Forum naming is retained.
- E&C remains the fourth sector; older sector values are handled only in migration and redirect logic.
