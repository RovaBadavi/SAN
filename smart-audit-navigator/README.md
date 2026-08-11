# Smart Audit Navigator

Smart Audit Navigator is a frontend-only, role-based workspace for digital maturity assessments, Discovery Workshops, engagement delivery, architecture context, commercial portfolio visibility, sector intelligence, findings review, roadmaps, reports, and local contextual search.

The application is built with React, TypeScript, Vite, Tailwind CSS, a shadcn-compatible component structure, Chart.js, Framer Motion, browser Local Storage, the Web Speech API, and optional Google Maps/Lumina integrations.

## Run locally

Requirements:

- Node.js 18 or newer
- npm
- A browser with Local Storage enabled

```bash
npm install
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173/`, and keep the terminal running.

Validation and production commands:

```bash
npm run check
npm run build
npm run preview
```

`npm run preview` requires a successful build because it serves the generated `dist` directory.

## Assessment Questionnaire

The questionnaire route uses one left-hand scorecard navigator rather than a page table of contents plus a second question sidebar.

Desktop behavior:

- 280px expanded question navigator
- 58px collapsed icon rail
- Sticky positioning below the application header
- Category expand/collapse controls
- Per-category progress, average score, and priority
- Question completion, score, evidence, transcript, and skipped indicators
- Local persistence through `sanPageSidebarCollapsed`

Mobile behavior:

- “Page questions” button
- Slide-in question drawer
- Full-width active question scorecard
- Drawer closes after a question is selected

The active question scorecard includes:

- Stable question code and title
- Category and priority context
- 1–5 maturity rating
- Rating-specific score criterion
- Assessment discussion prompts
- Current State Observation
- Evidence
- Consultant notes
- Follow-up questions
- Skip reason controls
- Transcript linkage
- Relevant client architecture elements
- Local Assessment Assistant context
- Previous, Next, Save and Continue, and first-incomplete navigation

Transcription remains active while the consultant moves between questions. Segments retain the question code/title active when captured and can be relinked.

## Eight assessment categories and stable numbering

The canonical category order is:

1. Operational Excellence
2. Quality
3. Asset Management
4. Change Management
5. Data Management
6. AI Technologies
7. Cybersecurity
8. WEF Assessment

Question codes use `category.question`, for example `1.1`, `2.3`, and `7.3`. Category selection order and sector focus do not change the category number. Admin reordering affects new assessments only; saved assessments preserve their question snapshot and codes.

Cybersecurity uses neutral governance, asset/access visibility, incident response, resilience, recovery, third-party risk, OT security, data protection, vulnerability/patch governance, and continuity themes. The question count remains configurable.

## Admin question configuration

Each sector/category or optional Sector Focus / Sub-segment can configure a variable question count. Every question supports:

- Short title and full question text
- Assessment prompts
- Rating criteria for values 1 through 5
- Evidence guidance
- Architecture layer tags
- Applicability through sector/focus configuration
- Order
- Default, optional, or follow-up status
- Add, edit, delete, reorder, duplicate, reset, and expanded-scorecard preview

Question resolution follows:

1. Focus-specific questions
2. Sector/category questions
3. Neutral defaults

## Client architecture context

Architecture is integrated into engagements rather than added as a separate top-level application tab.

Each reusable client/site architecture profile can capture:

- Business and Operating Model
- Processes and Workflows
- Applications and Systems
- Data and Information
- Integration and APIs
- Infrastructure and Cloud
- Operational Technology and Edge
- Cybersecurity and Identity
- Governance and Ownership

Architecture elements include description, vendor/version, owner, business function, criticality, lifecycle, hosting, site/region, data handled, interfaces/dependencies, constraints, known risks, notes, and current/target-state classification. Connections capture interfaces and data flows.

The layered HTML/SVG visualization supports:

- Current-state and target-state views
- Reference architecture overlay
- Layer, site, criticality, and lifecycle filters
- Relationship lines between systems
- Gap highlighting

Reference architecture options are local, configurable templates:

- Schneider Electric reference architecture
- Client-defined target architecture
- Custom reference architecture
- No reference architecture

The included Schneider Electric option contains neutral editable layer/capability placeholders only. No confidential or proprietary architecture content is embedded or invented.

Architecture mappings support alignment states:

- Aligned
- Partially aligned
- Gap identified
- Not applicable
- Requires validation

Mappings record evidence, business impact, technical impact, Cybersecurity impact, target-state direction, source question code, transcript links, and review state. Architecture gaps must pass through Findings Review before Results, recommendations, Roadmap, Gantt, and report output.

Discovery Workshops include a concise Architecture step and can promote captured systems/context into a reusable Client Architecture Profile.

## Manager commercial portfolio

The Manager Portfolio Command Center contains two compact AED-based visuals:

- **Commercial Matrix** by MMM, Water, CPG, and E&C
- **Commercial Value Flow** from Submitted to Transferred to Translated

Commercial stages are cumulative:

- Offers Submitted includes every commercial record.
- Offers Transferred includes Transferred and Translated records.
- Opportunities Translated includes Translated records.

Each record contributes only once to a given stage. Values use compact AED labels such as `AED 850K`, `AED 1.4M`, and `AED 12.8M`.

Matrix rows and cells open Engagements filtered by sector and commercial stage. Commercial details can be entered from New Assessment or an existing Engagement card and include offer title, AED value, stage, dates, and notes.

The Manager dashboard order is:

1. Manager hero with Commercial Matrix and Commercial Value Flow
2. Executive Attention Items
3. Operational Portfolio View
4. Manager Analytics Dashboard
5. Sector vs Industry Analytics
6. Recent Executive Reports / Handovers

There is no Manager Decision Queue or Manager Action Card section. Executive Attention excludes offer conversion, pending customer inputs, and report/handover alerts. Attention focuses on maturity, high-priority gaps, sector intelligence, Cybersecurity, urgent discovery, and architecture concerns.

## Role-specific dashboards and page navigation

Manager, Consultant, and Admin dashboards remain distinct. Normal pages use the collapsible page-section table of contents; the questionnaire replaces it with the hierarchical question navigator.

Role accents remain professional and restrained:

- Manager: emerald/teal
- Consultant: blue/cyan/teal
- Admin: violet/slate
- Assessment: emerald
- Discovery Workshop: amber/teal
- Analytics: blue/green

## Engagements and commercial details

Engagements includes Maturity Assessments and Discovery Workshops in card layouts. It supports search and filters for engagement type, sector, region, country, status, owner, Sector Focus / Sub-segment, transcript availability, attention level, report status, and commercial stage.

Commercial records use Local Storage and can be created, edited, or removed from relevant engagement cards.

## Contextual indexed search

The local index covers:

- Question codes and titles
- Score criteria and assessment prompts
- Current-state observations
- Evidence, notes, follow-up questions, and skip reasons
- Transcript segments with question traceability
- Client architecture profiles, elements, interfaces/data flows, reference capabilities, mappings, and gaps
- Commercial offer title, stage, sector, focus, consultant, dates, and AED value
- Assessments, Discovery Workshops, clients, reports, roadmaps, actions, sector analytics, and CPG framework content

Example supported searches include:

- `7.3`
- `legacy systems mentioned in Water engagements`
- `Cybersecurity gaps linked to OT architecture`
- `translated opportunities above AED 1M`
- `offers transferred in E&C`

Search remains entirely client-side. Results show source type, client/site, date, category/layer, question code, source, transcript timestamp, and a matched snippet where available.

## Findings, Results, Roadmap, and reports

Findings Review shows source question code/title, score, evidence, transcript source, and linked architecture layer/system. Draft findings and architecture mappings can be accepted, rejected, or edited.

Only accepted or edited items continue to:

- Results
- Recommendations
- Roadmap
- Compact Gantt
- Print-ready report

Skipped questions are excluded from scoring and shown with their reasons.

## Sectors and Sector Focus / Sub-segment

The only sectors are:

- MMM
- Water
- CPG
- E&C

Each sector has one optional `Sector Focus / Sub-segment` field. Legacy ENC, OPG, and EC data/routes are migrated or redirected to E&C without deleting or duplicating records.

## Main routes

```text
#/dashboard
#/engagements
#/actions/:actionId
#/discovery-workshop
#/discovery-workshop/new
#/discovery-workshop/:id
#/discovery-workshop/:id/report
#/new-assessment
#/assessment/:id
#/findings-review/:id
#/results/:id
#/roadmap/:id
#/report/:id
#/clients/engaged
#/analytics/MMM
#/analytics/Water
#/analytics/CPG
#/analytics/E%26C
```

## Optional environment variables

Copy `.env.example` to `.env.local` only when an optional integration is available:

```text
VITE_GOOGLE_MAPS_API_KEY=
VITE_LUMINA_WEF_ENABLED=false
VITE_LUMINA_WEF_SOURCE_URL=
VITE_WEF_STRATEGIC_INTELLIGENCE_KEY=
```

The app works without these variables. No key is hardcoded.

- The Consultant map uses Google Maps only when configured and otherwise keeps its visible inline SVG fallback.
- Industry intelligence uses cached/fallback Lumina / World Economic Forum profiles and never changes maturity scoring.
- Web Speech transcription uses browser-native capability where available and falls back to manual editing.

Do not send client names, site names, architecture content, notes, answers, transcripts, evidence, or scores to public services. Authenticated/private integrations, rate limiting, or CORS mediation should be moved to a backend or serverless function outside this frontend project.

## Local Storage

Primary keys include:

```text
sanAssessments
sanDiscoveryWorkshops
sanCustomQuestionBank
sanSubSegmentQuestionBank
sanCpgFramework
sanTranscripts
sanActiveRole
sanTheme
sanPageSidebarCollapsed
sanArchitectureProfiles
sanReferenceArchitectures
sanArchitectureMappings
sanCommercialRecords
luminaWefIndustryCache
sanRecoveryBackup
```

Sample records are seeded only when the related workspace data is initially absent. Existing user records are retained. Compatibility migration normalizes earlier record shapes, preserves IDs, snapshots question codes, and maps legacy fourth-sector values to E&C.

## Windows/npm troubleshooting

A successful project installation requires npm to reach `https://registry.npmjs.org/` and write to its cache. Test connectivity with:

```bat
npm ping
```

When a managed Windows device returns `EACCES`, close running Node/VS Code processes, try an Administrator terminal, and use a writable user cache:

```bat
mkdir %USERPROFILE%\npm-cache
npm config set cache "%USERPROFILE%\npm-cache" --global
npm cache verify
npm ping
```

A corporate firewall, proxy, endpoint-security policy, or VPN may require IT approval for `node.exe`, `npm.cmd`, and the npm registry. Do not repeatedly run `npm install` until `npm ping` succeeds.
