/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_SOURCE?: string;
  readonly VITE_DATAVERSE_QUERY_DEBUG?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
