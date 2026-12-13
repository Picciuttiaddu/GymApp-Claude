// FIX: Replaced the triple-slash directive with an explicit interface declaration
// to resolve a "Cannot find type definition file for 'vite/client'" error. This
// ensures `import.meta.env` is correctly typed without relying on module
// resolution that may be misconfigured.

interface ImportMetaEnv {
  // Environment variables exposed to the client via `import.meta.env` should be typed here.
  // Example: readonly VITE_API_KEY: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
