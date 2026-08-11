interface ImportMetaEnv {
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
  readonly VITE_WEF_STRATEGIC_INTELLIGENCE_KEY?: string;
  readonly VITE_LUMINA_WEF_SOURCE_URL?: string;
  readonly VITE_LUMINA_WEF_ENABLED?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
