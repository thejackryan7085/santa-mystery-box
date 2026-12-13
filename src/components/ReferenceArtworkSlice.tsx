import React, { useEffect, useState } from 'react';
import { ASSET_PATHS } from '../constants/assets';

export type ArtworkRegion =
  | 'hero_santa_box'
  | 'hero_village_tree'
  | 'hero_right_village'
  | 'santa_opening_box';

// Coordinates inside 1536 x 1024 reference composite asset
const REGION_RECTS: Record<
  ArtworkRegion,
  { sx: number; sy: number; sw: number; sh: number }
> = {
  // Center-right joyful Santa holding the glowing crimson mystery box with silver ribbon & '?' tag
  hero_santa_box: { sx: 550, sy: 0, sw: 710, sh: 558 },
  // Left snow-covered Christmas tree and warm Victorian streetlamp
  hero_village_tree: { sx: 0, sy: 100, sw: 240, sh: 458 },
  // Upper-right snowy Victoria Smith village cottages + aurora borealis
  hero_right_village: { sx: 1180, sy: 0, sw: 356, sh: 315 },
  // Bottom-left text-free painting of Santa with the glowing gift box bursting open
  santa_opening_box: { sx: 6, sy: 572, sw: 452, sh: 444 },
};

const cropCache = new Map<ArtworkRegion, string>();

interface ReferenceArtworkSliceProps {
  region: ArtworkRegion;
  alt: string;
  className?: string;
}

export const ReferenceArtworkSlice: React.FC<ReferenceArtworkSliceProps> = ({
  region,
  alt,
  className = '',
}) => {
  const rect = REGION_RECTS[region];
  const isHero = region === 'hero_santa_box';
  const [croppedUrl, setCroppedUrl] = useState<string | null>(
    () => cropCache.get(region) || null
  );

  useEffect(() => {
    if (cropCache.has(region)) {
      setCroppedUrl(cropCache.get(region)!);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = ASSET_PATHS.referenceArtwork();

    img.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = rect.sw;
        canvas.height = rect.sh;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(
          img,
          rect.sx,
          rect.sy,
          rect.sw,
          rect.sh,
          0,
          0,
          rect.sw,
          rect.sh
        );
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        cropCache.set(region, dataUrl);
        setCroppedUrl(dataUrl);
      } catch {
        // Fallback handled below
      }
    };

    return () => {
      cancelled = true;
    };
  }, [region, rect.sx, rect.sy, rect.sw, rect.sh]);

  if (!croppedUrl) {
    return (
      <div
        aria-label={alt}
        className={`bg-gradient-to-br from-[#102B4C] via-[#0A1E38] to-[#071426] ${className}`}
      />
    );
  }

  return (
    <img
      src={croppedUrl}
      alt={alt}
      width={rect.sw}
      height={rect.sh}
      fetchPriority={isHero ? 'high' : undefined}
      decoding={isHero ? undefined : 'async'}
      loading={isHero ? undefined : 'lazy'}
      referrerPolicy="no-referrer"
      className={className}
      draggable={false}
    />
  );
};
