import { useState, useEffect, useCallback, useMemo } from 'react';
import { apiRequest } from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';
import { resolveImageUrl } from '../api/config';

export type MobileBannerVertical = 'retail' | 'grocery' | 'food' | 'pharmacy' | 'services';

export interface MobileSectionBanner {
  image: string;
  link?: string | null;
}

export interface MobileSectionConfig {
  section: string;
  sectionTitle?: string;
  sectionTitleBn?: string;
  sectionEnabled?: boolean;
  bannerEnabled?: boolean;
  active?: boolean;
  banner?: MobileSectionBanner | null;
}

interface MobileSectionsResponse {
  success?: boolean;
  vertical?: string;
  sections?: MobileSectionConfig[];
}

export function useVerticalSectionBanners(vertical: MobileBannerVertical) {
  const [sectionsMap, setSectionsMap] = useState<Record<string, MobileSectionConfig>>({});

  useEffect(() => {
    let isMounted = true;
    apiRequest<MobileSectionsResponse>(API_ENDPOINTS.MOBILE.SECTIONS(vertical), {
      method: 'GET',
    })
      .then((res) => {
        if (!isMounted || !res?.success || !Array.isArray(res.sections)) return;
        const nextMap: Record<string, MobileSectionConfig> = {};
        res.sections.forEach((sec) => {
          if (sec?.section) {
            nextMap[sec.section] = sec;
          }
        });
        setSectionsMap(nextMap);
      })
      .catch(() => {
        // Keep defaults on error
      });

    return () => {
      isMounted = false;
    };
  }, [vertical]);

  const isSectionVisible = useCallback(
    (sectionKey: string): boolean => {
      const sec = sectionsMap[sectionKey];
      if (!sec) return true;
      return sec.sectionEnabled !== false;
    },
    [sectionsMap]
  );

  const getSectionBanner = useCallback(
    (sectionKey: string): MobileSectionBanner | null => {
      const sec = sectionsMap[sectionKey];
      if (!sec) return null;
      if (sec.sectionEnabled === false || sec.active !== true) return null;
      const rawImg = sec.banner?.image;
      if (typeof rawImg !== 'string' || rawImg.trim().length === 0) return null;
      const resolved = resolveImageUrl(rawImg) || rawImg.trim();
      if (!resolved) return null;
      return {
        image: resolved,
        link: sec.banner?.link || null,
      };
    },
    [sectionsMap]
  );

  return useMemo(
    () => ({
      sectionsMap,
      isSectionVisible,
      getSectionBanner,
    }),
    [sectionsMap, isSectionVisible, getSectionBanner]
  );
}
