import { useEffect, useMemo, useState } from 'react';
import { collection, doc, limit, onSnapshot, query } from 'firebase/firestore';
import { db, tsToMs } from '../lib/firebase';
import {
  DEFAULT_BANNER_CONFIG,
  DEFAULT_GENERAL_CONFIG,
  DEFAULT_MESSENGER_CONFIG,
  DEFAULT_SITE_FEATURES,
} from '../lib/featureSeed';
import {
  FeatureCategoryId,
  FeatureStatus,
  MessengerControlsConfig,
  SiteBannerConfig,
  SiteFeature,
  SiteGeneralConfig,
  UserProfile,
} from '../types/social';

export interface UseFeatureFlagsResult {
  features: SiteFeature[];
  featureMap: Record<string, SiteFeature>;
  isSeeded: boolean;
  loading: boolean;
  generalConfig: SiteGeneralConfig;
  bannerConfig: SiteBannerConfig;
  messengerConfig: MessengerControlsConfig;
  isEnabled: (id: string) => boolean;
  isVisible: (id: string) => boolean;
  getStatus: (id: string) => FeatureStatus;
  getLabel: (id: string, fallback: string, isBn?: boolean) => string;
  getCategoryItems: (category: FeatureCategoryId) => SiteFeature[];
}

export function useFeatureFlags(
  currentUser: UserProfile | null,
  isAdmin: boolean,
  isSignedIn: boolean,
): UseFeatureFlagsResult {
  const [rawFeatures, setRawFeatures] = useState<SiteFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [generalConfig, setGeneralConfig] = useState<SiteGeneralConfig>(DEFAULT_GENERAL_CONFIG);
  const [bannerConfig, setBannerConfig] = useState<SiteBannerConfig>(DEFAULT_BANNER_CONFIG);
  const [messengerConfig, setMessengerConfig] =
    useState<MessengerControlsConfig>(DEFAULT_MESSENGER_CONFIG);

  useEffect(() => {
    if (!isSignedIn) {
      setLoading(false);
      return;
    }

    const qFeatures = query(collection(db, 'siteFeatures'), limit(350));
    const unsubFeatures = onSnapshot(
      qFeatures,
      (snap) => {
        const list: SiteFeature[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name || d.id),
              nameBn: data.nameBn ? String(data.nameBn) : '',
              description: String(data.description || ''),
              icon: String(data.icon || 'Sliders'),
              category: (data.category as FeatureCategoryId) || 'saved_others',
              status: (data.status as FeatureStatus) || 'enabled',
              visibility: (data.visibility as SiteFeature['visibility']) || 'all',
              countryCode: data.countryCode ? String(data.countryCode) : '',
              order: typeof data.order === 'number' ? data.order : 0,
              parentId: data.parentId ? String(data.parentId) : '',
              routePath: data.routePath ? String(data.routePath) : '',
              updatedAtMs: tsToMs(data.updatedAt),
            };
          })
          .sort((a, b) => a.order - b.order);
        setRawFeatures(list);
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
    );

    const unsubGeneral = onSnapshot(
      doc(db, 'siteConfig', 'general'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setGeneralConfig({
            siteName: String(data.siteName || DEFAULT_GENERAL_CONFIG.siteName),
            tagline: String(data.tagline || DEFAULT_GENERAL_CONFIG.tagline),
            logoUrl: String(data.logoUrl || ''),
            defaultLanguage: data.defaultLanguage === 'bn' ? 'bn' : 'en',
            maintenanceMode: Boolean(data.maintenanceMode),
            maintenanceMessage: String(
              data.maintenanceMessage || DEFAULT_GENERAL_CONFIG.maintenanceMessage,
            ),
            registrationEnabled:
              typeof data.registrationEnabled === 'boolean' ? data.registrationEnabled : true,
            minAgeLimit: typeof data.minAgeLimit === 'number' ? data.minAgeLimit : 13,
            seoTitle: String(data.seoTitle || DEFAULT_GENERAL_CONFIG.seoTitle),
            seoDescription: String(data.seoDescription || DEFAULT_GENERAL_CONFIG.seoDescription),
            updatedAtMs: tsToMs(data.updatedAt),
          });
        }
      },
      () => {},
    );

    const unsubBanner = onSnapshot(
      doc(db, 'siteConfig', 'banner'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setBannerConfig({
            enabled: Boolean(data.enabled),
            title: String(data.title || ''),
            message: String(data.message || ''),
            type:
              data.type === 'warning' || data.type === 'success' || data.type === 'urgent'
                ? data.type
                : 'info',
            ctaLabel: String(data.ctaLabel || ''),
            ctaUrl: String(data.ctaUrl || ''),
            dismissible: typeof data.dismissible === 'boolean' ? data.dismissible : true,
            updatedAtMs: tsToMs(data.updatedAt),
          });
        }
      },
      () => {},
    );

    const unsubMessenger = onSnapshot(
      doc(db, 'siteConfig', 'messenger'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setMessengerConfig({
            ...DEFAULT_MESSENGER_CONFIG,
            ...data,
            updatedAtMs: tsToMs(data.updatedAt),
          });
        }
      },
      () => {},
    );

    return () => {
      unsubFeatures();
      unsubGeneral();
      unsubBanner();
      unsubMessenger();
    };
  }, [isSignedIn]);

  const isSeeded = rawFeatures.length > 0;

  const features = useMemo<SiteFeature[]>(() => {
    if (rawFeatures.length > 0) return rawFeatures;
    return DEFAULT_SITE_FEATURES.map((f) => ({ ...f, updatedAtMs: 0 }));
  }, [rawFeatures]);

  const featureMap = useMemo(() => {
    const map: Record<string, SiteFeature> = {};
    for (const f of features) {
      map[f.id] = f;
    }
    return map;
  }, [features]);

  const canSeeVisibility = useMemo(() => {
    return (feat: SiteFeature | undefined): boolean => {
      if (!feat) return true;
      if (isAdmin) return true;
      if (feat.visibility === 'admin_only') return false;
      if (feat.visibility === 'verified_only' && !currentUser?.isVerified) return false;
      return true;
    };
  }, [currentUser?.isVerified, isAdmin]);

  const isEnabled = useMemo(() => {
    return (id: string): boolean => {
      const feat = featureMap[id];
      if (!feat) return true;
      if (feat.status === 'disabled' || feat.status === 'hidden') return false;
      if (feat.status === 'coming_soon' && !isAdmin) return false;
      return canSeeVisibility(feat);
    };
  }, [canSeeVisibility, featureMap, isAdmin]);

  const isVisible = useMemo(() => {
    return (id: string): boolean => {
      const feat = featureMap[id];
      if (!feat) return true;
      if (feat.status === 'hidden' || feat.status === 'disabled') return false;
      return canSeeVisibility(feat);
    };
  }, [canSeeVisibility, featureMap]);

  const getStatus = useMemo(() => {
    return (id: string): FeatureStatus => featureMap[id]?.status ?? 'enabled';
  }, [featureMap]);

  const getLabel = useMemo(() => {
    return (id: string, fallback: string, isBn = false): string => {
      const feat = featureMap[id];
      if (!feat) return fallback;
      if (isBn && feat.nameBn) return feat.nameBn;
      return feat.name || fallback;
    };
  }, [featureMap]);

  const getCategoryItems = useMemo(() => {
    return (category: FeatureCategoryId): SiteFeature[] =>
      features
        .filter((f) => f.category === category)
        .sort((a, b) => a.order - b.order);
  }, [features]);

  return {
    features,
    featureMap,
    isSeeded,
    loading,
    generalConfig,
    bannerConfig,
    messengerConfig,
    isEnabled,
    isVisible,
    getStatus,
    getLabel,
    getCategoryItems,
  };
}
