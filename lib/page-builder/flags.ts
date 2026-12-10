/**
 * Feature flag gating all Pro Component Library behavior.
 * When false (default), the product runs the exact legacy pipeline.
 */
export function isProLibraryEnabled(): boolean {
  return process.env.ENABLE_PRO_LIBRARY === "true";
}
