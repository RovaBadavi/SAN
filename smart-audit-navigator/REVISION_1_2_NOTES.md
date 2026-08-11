# Smart Audit Navigator 1.2.0 Revision Notes

## Page section navigation
- Added a reusable `PageSectionSidebar.tsx` page-level table of contents.
- Supports desktop open/collapsed states, sticky positioning, icon-only collapsed mode, active section highlighting, smooth section scrolling, mobile drawer behavior, reduced-motion preferences, and Local Storage persistence using `sanPageSidebarCollapsed`.
- Added role-specific section lists for Manager, Consultant, and Admin dashboards.
- Added route-specific section lists for Engagements, assessments, Discovery Workshops, Findings Review, Results, Roadmap, Sector Analytics, and reports.
- Manager page navigation intentionally excludes Manager Decision Queue / Manager Action Cards, as required.

## Cybersecurity category
- Added Cybersecurity as the eighth assessment category.
- Updated the TypeScript category union and global category list.
- Added neutral default question-bank topics covering governance, risk ownership, identity and access, asset visibility, incident response, backup/recovery, awareness, and third-party considerations.
- Added sector priority mappings for Cybersecurity.
- Added Cybersecurity to CPG framework defaults, recommendation generation, sector analytics, question-bank configuration, focused assessment selection, search indexing, scoring, findings, roadmap, and reporting flows through the shared category model.
- Existing assessments remain unchanged; new assessments can select Cybersecurity independently.

## Compatibility
- Retains React + TypeScript + Vite, Tailwind, shadcn-compatible structure, Local Storage persistence, role dashboards, Engagements terminology, Discovery Workshop and transcription flows, sector/sub-segment frameworks, Findings Review, contextual search, Lumina / World Economic Forum naming, E&C naming, map fallback, and frontend-only constraints.
