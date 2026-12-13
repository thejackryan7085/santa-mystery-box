function getBaseUrl(): string {
  const base = import.meta.env.BASE_URL || '/';
  return base.endsWith('/') ? base : `${base}/`;
}

export const ASSET_PATHS = {
  victoriaLogo: () => `${getBaseUrl()}assets/victoria-logo.jpg`,
  referenceArtwork: () =>
    `${getBaseUrl()}assets/aistudio/file_00000000775c8208b7686e6f5b08f4df_cf0231a9.png`,
} as const;
