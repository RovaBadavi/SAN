# Project Structure

```text
smart-audit-navigator/
├── src/
│   ├── components/
│   │   ├── blocks/
│   │   │   ├── ActionClientList.tsx
│   │   │   ├── AdminConfiguration.tsx
│   │   │   ├── AppErrorBoundary.tsx
│   │   │   ├── ArchitectureContextPanel.tsx
│   │   │   ├── ArchitectureGapView.tsx
│   │   │   ├── ArchitectureMapping.tsx
│   │   │   ├── AssessmentAssistant.tsx
│   │   │   ├── AssessmentQuestionCard.tsx
│   │   │   ├── AssessmentQuestionNavigator.tsx
│   │   │   ├── AssessmentQuestionnaire.tsx
│   │   │   ├── ChatAssistant.tsx
│   │   │   ├── ClientArchitectureProfile.tsx
│   │   │   ├── ClientsEngaged.tsx
│   │   │   ├── CommercialDetailsEditor.tsx
│   │   │   ├── CommercialMatrix.tsx
│   │   │   ├── CommercialValueFlow.tsx
│   │   │   ├── ConsultantWorkspace.tsx
│   │   │   ├── CpgScorecardFramework.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── DiscoveryAssistant.tsx
│   │   │   ├── DiscoveryWorkshop.tsx
│   │   │   ├── DiscoveryWorkshopEditor.tsx
│   │   │   ├── DiscoveryWorkshopReport.tsx
│   │   │   ├── Engagements.tsx
│   │   │   ├── FindingsReview.tsx
│   │   │   ├── GanttRoadmap.tsx
│   │   │   ├── GlobalSearch.tsx
│   │   │   ├── ManagerAnalyticsDashboard.tsx
│   │   │   ├── ManagerWorkspace.tsx
│   │   │   ├── MeetingTranscript.tsx
│   │   │   ├── NewAssessment.tsx
│   │   │   ├── OperationalPortfolioView.tsx
│   │   │   ├── PageSectionSidebar.tsx
│   │   │   ├── ReferenceArchitectureAdmin.tsx
│   │   │   ├── RegionalAssessmentMap.tsx
│   │   │   ├── ReportPreview.tsx
│   │   │   ├── Results.tsx
│   │   │   ├── Roadmap.tsx
│   │   │   ├── RoleDashboardHero.tsx
│   │   │   ├── SearchResultsPanel.tsx
│   │   │   ├── SectorAnalyticsDetail.tsx
│   │   │   ├── SectorCustomerRadar.tsx
│   │   │   ├── SectorIndustryComparison.tsx
│   │   │   ├── TranscriptionPanel.tsx
│   │   │   └── shared.tsx
│   │   └── ui/
│   │       ├── badge.tsx
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── glow.tsx
│   │       ├── hero-with-mockup.tsx
│   │       ├── input.tsx
│   │       ├── mockup.tsx
│   │       ├── modal.tsx
│   │       ├── select.tsx
│   │       ├── tabs.tsx
│   │       └── textarea.tsx
│   ├── data/
│   │   ├── architectureDefaults.ts
│   │   ├── commercialData.ts
│   │   ├── cpgFramework.ts
│   │   ├── demoData.ts
│   │   ├── discoveryWorkshopDefaults.ts
│   │   ├── industryIntelligence.ts
│   │   ├── portfolioMetrics.ts
│   │   ├── priorityMatrix.ts
│   │   ├── sectorAnalytics.ts
│   │   └── sectorSubSegments.ts
│   ├── lib/
│   │   ├── chart.ts
│   │   ├── navigation.ts
│   │   └── utils.ts
│   ├── services/
│   │   ├── actionService.ts
│   │   ├── architectureMappingService.ts
│   │   ├── architectureService.ts
│   │   ├── assessmentService.ts
│   │   ├── commercialService.ts
│   │   ├── contextualSearchService.ts
│   │   ├── dataCompatibilityService.ts
│   │   ├── discoveryWorkshopService.ts
│   │   ├── engagementService.ts
│   │   ├── luminaWefIndustryService.ts
│   │   ├── mapService.ts
│   │   ├── portfolioService.ts
│   │   ├── questionBankService.ts
│   │   ├── recommendationService.ts
│   │   ├── roadmapService.ts
│   │   ├── scoringService.ts
│   │   ├── searchIndexService.ts
│   │   ├── storageService.ts
│   │   └── transcriptionService.ts
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── .env.example
├── .gitignore
├── FIX_NOTES.md
├── PROJECT_STRUCTURE.md
├── README.md
├── REVISION_1_2_NOTES.md
├── REVISION_1_3_NOTES.md
├── REVISION_NOTES.md
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

## Revision 1.3 implementation map

| Requirement | Primary implementation |
|---|---|
| Single hierarchical questionnaire sidebar | `AssessmentQuestionNavigator.tsx`, `AssessmentQuestionnaire.tsx`, `App.tsx` |
| Collapsible active scorecard | `AssessmentQuestionCard.tsx` |
| Canonical question codes | `types/index.ts`, `questionBankService.ts`, `dataCompatibilityService.ts` |
| Rich Admin question editing | `AdminConfiguration.tsx` |
| Persistent question-linked transcription | `TranscriptionPanel.tsx`, `MeetingTranscript.tsx`, `transcriptionService.ts` |
| Client architecture profiles and visualization | `ClientArchitectureProfile.tsx`, `architectureService.ts`, `architectureDefaults.ts` |
| Question-level architecture context | `ArchitectureContextPanel.tsx` |
| Architecture mapping and gaps | `ArchitectureMapping.tsx`, `ArchitectureGapView.tsx`, `architectureMappingService.ts` |
| Reference architecture administration | `ReferenceArchitectureAdmin.tsx` |
| Discovery architecture capture | `DiscoveryWorkshopEditor.tsx` |
| Commercial Matrix and Value Flow | `CommercialMatrix.tsx`, `CommercialValueFlow.tsx`, `RoleDashboardHero.tsx` |
| Commercial entry and cumulative aggregation | `CommercialDetailsEditor.tsx`, `commercialService.ts`, `commercialData.ts` |
| Architecture/commercial/question-code search | `searchIndexService.ts`, `contextualSearchService.ts`, `SearchResultsPanel.tsx` |
| Accepted architecture findings in outputs | `FindingsReview.tsx`, `Results.tsx`, `roadmapService.ts`, `ReportPreview.tsx` |
| Local persistence and legacy migration | `storageService.ts`, `dataCompatibilityService.ts` |
