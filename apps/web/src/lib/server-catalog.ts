import {
  haversineKm,
  type ApiResponse,
  type AttractionKind,
  type AttractionSummaryDto,
  type ConfidenceLevel,
  type DestinationDetailDto,
  type DestinationSummaryDto,
  type GeoPoint,
  type IndianRegion,
  type Locale,
  type MapClientConfigDto,
  type PaginatedResult,
  type RouteEstimateDto,
  type StateSummaryDto,
  type TerritoryType,
  type TourismCategoryDto,
  type TransportPreference,
  type VirtualSceneDto,
} from '@safarnama/shared-types';
import snapshotData from '@/data/catalog-snapshot.json';

interface SnapshotState {
  code: string;
  territoryType: TerritoryType;
  region: IndianRegion;
  nameEn: string;
  nameHi: string;
  capitalEn: string;
  capitalHi: string;
  highlightsEn: string;
  highlightsHi: string;
  centroid: GeoPoint;
}

interface SnapshotCategory {
  slug: string;
  labelEn: string;
  labelHi: string;
  descriptionEn: string;
  descriptionHi: string;
  sortOrder: number;
}

interface SnapshotRegion {
  slug: string;
  nameEn: string;
  nameHi: string;
  descriptionEn: string;
  descriptionHi: string;
}

interface SnapshotDestinationCopy {
  name: string;
  tagline: string;
  overview: string;
  historySummary: string;
  gettingThere: string;
  localEtiquette: string;
  accessibilityInfo: string;
  safetyNote: string;
}

interface SnapshotDestination {
  slug: string;
  stateCode: string;
  regionSlug: string;
  primaryCategorySlug: string;
  categorySlugs: string[];
  coordinates: GeoPoint;
  suggestedDaysMin: number;
  suggestedDaysMax: number;
  elevationMeters: number | null;
  bestSeasonLabelEn: string;
  bestSeasonLabelHi: string;
  isHiddenGem: boolean;
  hasVirtual3D: boolean;
  cmsStatus: 'draft' | 'in_review' | 'published' | 'archived';
  confidenceLevel: ConfidenceLevel;
  nearestRailwayStation: string;
  nearestAirport: string;
  heroImageUrl: string;
  heroAltEn: string;
  heroAltHi: string;
  dailyBudgetBenchmarksInr: {
    budget: number;
    midrange: number;
    comfort: number;
    noteEn: string;
    noteHi: string;
  };
  en: SnapshotDestinationCopy;
  hi: SnapshotDestinationCopy;
  attractions: Array<{
    slug: string;
    kind: AttractionKind;
    coordinates: GeoPoint;
    suggestedDurationMinutes: number;
    cmsStatus: 'draft' | 'in_review' | 'published' | 'archived';
    confidenceLevel: ConfidenceLevel;
    enName: string;
    enSummary: string;
    hiName: string;
    hiSummary: string;
  }>;
  experiences: Array<{
    slug: string;
    experienceKind:
      | 'guided_walk'
      | 'craft_workshop'
      | 'safari_zone'
      | 'boat_ferry'
      | 'cultural_performance'
      | 'trek';
    durationMinutes: number;
    enTitle: string;
    hiTitle: string;
    enDescription: string;
    hiDescription: string;
    enSafetyGuidance: string | null;
    hiSafetyGuidance: string | null;
  }>;
  festivals: Array<{
    slug: string;
    typicalMonths: number[];
    enName: string;
    hiName: string;
    enSignificance: string;
    hiSignificance: string;
    enVisitorEtiquette: string;
    hiVisitorEtiquette: string;
  }>;
  cuisines: Array<{
    slug: string;
    courseType: 'main' | 'snack' | 'dessert' | 'beverage' | 'thali';
    dietaryClassification: 'vegetarian' | 'vegan' | 'pescatarian' | 'mixed';
    enDishName: string;
    hiDishName: string;
    enDescription: string;
    hiDescription: string;
    enWhereFound: string;
    hiWhereFound: string;
  }>;
  seasonalWindows: Array<{
    monthStart: number;
    monthEnd: number;
    suitability: 'peak' | 'pleasant' | 'shoulder' | 'caution' | 'avoid';
    enSummary: string;
    hiSummary: string;
  }>;
  relatedSlugs: Array<{
    targetSlug: string;
    relationshipType: string;
    approxDistanceKm: number | null;
  }>;
}

interface CatalogSnapshot {
  states: SnapshotState[];
  regions: SnapshotRegion[];
  categories: SnapshotCategory[];
  destinations: SnapshotDestination[];
}

const CATALOG = snapshotData as unknown as CatalogSnapshot;

const STATE_BY_CODE = new Map(CATALOG.states.map((s) => [s.code.toUpperCase(), s]));
const REGION_BY_SLUG = new Map(CATALOG.regions.map((r) => [r.slug, r]));
const CATEGORY_BY_SLUG = new Map(CATALOG.categories.map((c) => [c.slug, c]));
const DEST_BY_SLUG = new Map(CATALOG.destinations.map((d) => [d.slug, d]));

const PUBLISHED_COUNT_BY_STATE = new Map<string, number>();
for (const dest of CATALOG.destinations) {
  if (dest.cmsStatus === 'published') {
    PUBLISHED_COUNT_BY_STATE.set(
      dest.stateCode,
      (PUBLISHED_COUNT_BY_STATE.get(dest.stateCode) ?? 0) + 1,
    );
  }
}

const EMBEDDED_VIRTUAL_SCENES: VirtualSceneDto[] = [
  {
    id: 'scene-hampi-vittala',
    slug: 'hampi-vittala-courtyard',
    destinationSlug: 'hampi',
    titleEn: 'Vittala Temple & Stone Chariot Courtyard',
    titleHi: 'विट्ठल मंदिर एवं पाषाण रथ प्रांगण',
    locationLabelEn: 'Hampi UNESCO World Heritage Site · Karnataka',
    locationLabelHi: 'हम्पी यूनेस्को विश्व धरोहर स्थल · कर्नाटक',
    availableModalities: ['photo_360', 'webxr_vr', 'external_headset'],
    activeModalityDefault: 'photo_360',
    panoramaImageUrl: '/images/panoramas/hampi-360.jpg',
    video360Available: false,
    video360NoteEn:
      'Licensed 360-degree equirectangular video is not yet published for Hampi; Safarnama never disguises static panoramas as 360 video.',
    video360NoteHi:
      'हम्पी के लिए लाइसेंस-प्राप्त 360-डिग्री वीडियो अभी प्रकाशित नहीं है; सफ़रनामा स्थिर पैनोरमा को वीडियो के रूप में प्रस्तुत नहीं करता।',
    archetype3d: 'hampi_chariot',
    creatorAttribution: 'Safarnama Digital Heritage Archive',
    licenseCode: 'CC-BY-4.0',
    mediaDisclosureEn:
      'Panoramic courtyard plate mapped onto an interactive equirectangular sphere for calm web viewing.',
    mediaDisclosureHi: 'इंटरैक्टिव पैनोरमिक स्फीयर पर मानचित्रित प्रांगण प्लेट।',
    audioGuideEn:
      'You are standing inside the sixteenth-century Vittala courtyard in Vijayanagara. Carved from grey-gold local granite, the Garuda Shrine stone chariot and the resonant musical pillars of the Mahamandapa anchor the sacred east-west axis.',
    audioGuideHi:
      'आप सोलहवीं सदी के विजयनगर स्थित विट्ठल मंदिर प्रांगण में खड़े हैं। स्थानीय ग्रेनाइट से निर्मित गरुड़ पाषाण रथ और संगीतमय स्तंभों वाला महामंडप इस प्रांगण की मुख्य धुरी हैं।',
    externalHeadsetNoteEn:
      'WebXR immersive-vr is enabled automatically only when navigator.xr detects an active VR headset runtime.',
    externalHeadsetNoteHi:
      'WebXR VR केवल तभी सक्रिय होता है जब ब्राउज़र वास्तविक VR हेडसेट हार्डवेयर की पुष्टि करे।',
    hotspots: [
      {
        id: 'hs-hampi-chariot',
        yawDeg: 0,
        pitchDeg: -5,
        position3d: [0, 1.35, 0],
        titleEn: 'Garuda Stone Chariot Core',
        titleHi: 'गरुड़ पाषाण रथ केंद्र',
        detailEn:
          'Built during Krishnadevaraya’s reign to house Garuda facing the Vittala sanctum; modular granite blocks are joined with tongue-and-groove precision.',
        detailHi:
          'कृष्णदेवराय के शासनकाल में निर्मित गरुड़ मंदिर; इसके ग्रेनाइट खंड सटीक जोड़ तकनीक से स्थापित हैं।',
        verificationTag: 'verified_history',
      },
      {
        id: 'hs-hampi-wheels',
        yawDeg: 35,
        pitchDeg: -14,
        position3d: [1.35, 0.55, 0.65],
        titleEn: 'Lotus-Spoked Granite Wheels',
        titleHi: 'कमल-अरा युक्त ग्रेनाइट पहिये',
        detailEn:
          'Four sculpted wheels frame the chariot plinth; ASI conservation notes modern stone stabilization wedges beneath the rims.',
        detailHi:
          'चार नक्काशीदार पहिये रथ पीठिका के दोनों ओर स्थित हैं; ASI द्वारा संरक्षण हेतु इन्हें स्थिर किया गया है।',
        verificationTag: 'architectural_observation',
      },
    ],
  },
  {
    id: 'scene-konark-jagamohana',
    slug: 'konark-sun-temple-courtyard',
    destinationSlug: 'konark',
    titleEn: 'Konark Surya Temple & Chariot Plinth',
    titleHi: 'कोणार्क सूर्य मंदिर एवं रथ पीठिका',
    locationLabelEn: 'Konark UNESCO Monument · Puri Coast, Odisha',
    locationLabelHi: 'कोणार्क यूनेस्को स्मारक · पुरी तट, ओडिशा',
    availableModalities: ['photo_360', 'webxr_vr', 'external_headset'],
    activeModalityDefault: 'photo_360',
    panoramaImageUrl: '/images/panoramas/konark-360.jpg',
    video360Available: false,
    video360NoteEn:
      'Licensed 360-degree equirectangular video is pending coastal ASI aerial clearance.',
    video360NoteHi:
      'तटीय ASI अनुमति प्रतीक्षारत होने के कारण 360° वीडियो अभी उपलब्ध नहीं है।',
    archetype3d: 'konark_temple',
    creatorAttribution: 'Safarnama Kalinga Heritage Study',
    licenseCode: 'CC-BY-4.0',
    mediaDisclosureEn:
      'Archival panoramic study plate of the 13th-century Kalinga sandstone complex.',
    mediaDisclosureHi: '13वीं सदी के कलिंग बलुआ पत्थर मंदिर परिसर की अभिलेखीय पैनोरमिक प्लेट।',
    audioGuideEn:
      'Conceived in the thirteenth century under Narasimhadeva I, the Konark Sun Temple renders Surya’s cosmic chariot in weathered khondalite sandstone, ringed by twenty-four sculpted sundial wheels along its high platform.',
    audioGuideHi:
      'नरसिंहदेव प्रथम के काल में तेरहवीं सदी में निर्मित कोणार्क सूर्य मंदिर सूर्य देव के ब्रह्मांडीय रथ का रूप है।',
    externalHeadsetNoteEn: 'Hardware WebXR VR activates only on compliant headset browsers.',
    externalHeadsetNoteHi: 'WebXR VR केवल समर्थित हेडसेट ब्राउज़र पर सक्रिय होता है।',
    hotspots: [
      {
        id: 'hs-konark-wheels',
        yawDeg: 18,
        pitchDeg: -10,
        position3d: [1.45, 0.72, 0.9],
        titleEn: '24 Sundial Chariot Wheels',
        titleHi: '24 धूपघड़ी रथ चक्र',
        detailEn:
          'Twelve pairs of eight-spoked khondalite wheels aligned to cast shadow-time readings across beaded medallions.',
        detailHi:
          'आठ मुख्य अरों वाले बारह जोड़ी चक्र जो सूर्य की छाया से समय दर्शाते हैं।',
        verificationTag: 'verified_history',
      },
    ],
  },
  {
    id: 'scene-ladakh-pangong',
    slug: 'ladakh-pangong-monastic-ridge',
    destinationSlug: 'leh-ladakh',
    titleEn: 'Pangong High-Altitude Basin & Chorten Ridge',
    titleHi: 'पैंगोंग उच्च-ऊँचाई झील एवं स्तूप कटक',
    locationLabelEn: 'Ladakh Union Territory · ~4,225 m ASL',
    locationLabelHi: 'लद्दाख केंद्र शासित प्रदेश · ~4,225 मीटर ऊँचाई',
    availableModalities: ['photo_360', 'webxr_vr', 'external_headset'],
    activeModalityDefault: 'photo_360',
    panoramaImageUrl: '/images/panoramas/ladakh-360.jpg',
    video360Available: false,
    video360NoteEn:
      'High-altitude drone 360 video requires Indian civil aviation & border permit verification.',
    video360NoteHi: 'उच्च-ऊँचाई 360 वीडियो के लिए विमानन एवं सीमा अनुमति आवश्यक है।',
    archetype3d: 'ladakh_chorten',
    creatorAttribution: 'Safarnama Himalayan Study Archive',
    licenseCode: 'CC-BY-4.0',
    mediaDisclosureEn: 'Daylight panoramic lakeside study plate of Pangong Tso.',
    mediaDisclosureHi: 'पैंगोंग त्सो झील के दिन के पैनोरमा की अध्ययन प्लेट।',
    audioGuideEn:
      'Sitting above four thousand meters in the trans-Himalayan rainshadow, Ladakh’s monasteries and whitewashed chortens are engineered from rammed earth, sun-dried mudbrick, and local willow-poplar timber.',
    audioGuideHi:
      'चार हजार मीटर से अधिक ऊँचाई पर स्थित लद्दाख के मठ और श्वेत स्तूप स्थानीय मिट्टी और लकड़ी से निर्मित हैं।',
    externalHeadsetNoteEn:
      'WebXR headset viewing activates only on hardware with immersive-vr support.',
    externalHeadsetNoteHi: 'WebXR हेडसेट मोड केवल संगत VR उपकरणों पर सक्रिय होता है।',
    hotspots: [
      {
        id: 'hs-ladakh-acclimatize',
        yawDeg: 28,
        pitchDeg: -4,
        position3d: [1.3, 0.9, 0.5],
        titleEn: 'Acclimatization & Altitude Advisory',
        titleHi: 'ऊँचाई अनुकूलन परामर्श',
        detailEn:
          'Rest 48 hours in Leh (~3,524 m) before crossing passes above 4,200 m; carry warm windproof layers year-round.',
        detailHi:
          '4,200 मीटर से ऊँचे दर्रों से पहले लेह में 48 घंटे विश्राम और अनुकूलन आवश्यक है।',
        verificationTag: 'visitor_advisory',
      },
    ],
  },
];

function resolveLocaleParam(raw: string | null): Locale {
  return raw === 'hi' ? 'hi' : 'en';
}

function parseIntParam(raw: string | null, fallback: number, min: number, max: number): number {
  const n = raw ? Number.parseInt(raw, 10) : fallback;
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function parseFloatParam(raw: string | null): number | undefined {
  if (!raw) return undefined;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : undefined;
}

function seasonMatchesMonths(
  season: string,
  windows: SnapshotDestination['seasonalWindows'],
): boolean {
  const targetMonths: Record<string, number[]> = {
    winter: [11, 12, 1, 2],
    summer: [3, 4, 5, 6],
    monsoon: [7, 8, 9],
  };
  const desired = targetMonths[season];
  if (!desired) return true;
  return windows.some((win) => {
    if (win.suitability !== 'peak' && win.suitability !== 'pleasant') return false;
    return desired.some((m) =>
      win.monthStart <= win.monthEnd
        ? m >= win.monthStart && m <= win.monthEnd
        : m >= win.monthStart || m <= win.monthEnd,
    );
  });
}

function mapSummary(
  seed: SnapshotDestination,
  locale: Locale,
  distanceKm?: number,
): DestinationSummaryDto {
  const state = STATE_BY_CODE.get(seed.stateCode.toUpperCase());
  const region = REGION_BY_SLUG.get(seed.regionSlug);
  const copy = locale === 'hi' ? seed.hi : seed.en;

  return {
    id: `catalog-dest-${seed.slug}`,
    slug: seed.slug,
    stateCode: seed.stateCode,
    stateNameEn: state?.nameEn ?? seed.stateCode,
    stateNameHi: state?.nameHi ?? seed.stateCode,
    regionNameEn: region?.nameEn ?? null,
    primaryCategorySlug: seed.primaryCategorySlug,
    categorySlugs: [...seed.categorySlugs],
    coordinates: seed.coordinates,
    ...(distanceKm !== undefined ? { distanceKm } : {}),
    suggestedDaysMin: seed.suggestedDaysMin,
    suggestedDaysMax: seed.suggestedDaysMax,
    bestSeasonLabel: locale === 'hi' ? seed.bestSeasonLabelHi : seed.bestSeasonLabelEn,
    isHiddenGem: seed.isHiddenGem,
    hasVirtual3D: seed.hasVirtual3D,
    confidenceLevel: seed.confidenceLevel,
    cmsStatus: seed.cmsStatus,
    publishedAt: '2026-01-15T00:00:00.000Z',
    locale,
    name: copy.name,
    tagline: copy.tagline,
    overview: copy.overview,
    heroImageUrl: seed.heroImageUrl,
    heroAltText: locale === 'hi' ? seed.heroAltHi : seed.heroAltEn,
  };
}

function mapDetail(slug: string, locale: Locale): DestinationDetailDto | null {
  const seed = DEST_BY_SLUG.get(slug);
  if (!seed || seed.cmsStatus !== 'published') return null;

  const summary = mapSummary(seed, locale);
  const copy = locale === 'hi' ? seed.hi : seed.en;

  return {
    ...summary,
    translationFallback: false,
    elevationMeters: seed.elevationMeters,
    nearestRailwayStation: seed.nearestRailwayStation,
    nearestAirport: seed.nearestAirport,
    historySummary: copy.historySummary,
    gettingThere: copy.gettingThere,
    localEtiquette: copy.localEtiquette,
    accessibilityInfo: copy.accessibilityInfo,
    safetyNote: copy.safetyNote,
    seo: {
      title:
        locale === 'hi'
          ? `${copy.name} यात्रा मार्गदर्शिका | सफ़रनामा`
          : `${copy.name} Travel Guide & Heritage | Safarnama`,
      description: copy.tagline,
    },
    categories: seed.categorySlugs
      .map((catSlug) => CATEGORY_BY_SLUG.get(catSlug))
      .filter((c): c is SnapshotCategory => Boolean(c))
      .map((c) => ({ slug: c.slug, label_en: c.labelEn, label_hi: c.labelHi })),
    media: [
      {
        cdn_url: seed.heroImageUrl,
        media_type: 'image',
        role: 'hero',
        creator_attribution: 'Safarnama Editorial Asset Library',
        license_code: 'COMMISSIONED-SAFARNAMA',
        alt_text_en: seed.heroAltEn,
        alt_text_hi: seed.heroAltHi,
      },
    ],
    attractions: seed.attractions
      .filter((a) => a.cmsStatus === 'published')
      .map((a) => ({
        id: `catalog-attr-${a.slug}`,
        slug: a.slug,
        destinationSlug: seed.slug,
        attractionKind: a.kind,
        coordinates: a.coordinates,
        suggestedDurationMinutes: a.suggestedDurationMinutes,
        entryFeeVerified: false,
        entryFeeIndianInr: null,
        entryFeeForeignInr: null,
        confidenceLevel: a.confidenceLevel,
        locale,
        name: locale === 'hi' ? a.hiName : a.enName,
        summary: locale === 'hi' ? a.hiSummary : a.enSummary,
      })),
    experiences: seed.experiences.map((e) => ({
      slug: e.slug,
      experienceKind: e.experienceKind,
      durationMinutes: e.durationMinutes,
      title: locale === 'hi' ? e.hiTitle : e.enTitle,
      description: locale === 'hi' ? e.hiDescription : e.enDescription,
      safetyGuidance: locale === 'hi' ? e.hiSafetyGuidance : e.enSafetyGuidance,
    })),
    festivals: seed.festivals.map((f) => ({
      slug: f.slug,
      typicalMonths: f.typicalMonths,
      name: locale === 'hi' ? f.hiName : f.enName,
      significance: locale === 'hi' ? f.hiSignificance : f.enSignificance,
      visitorEtiquette: locale === 'hi' ? f.hiVisitorEtiquette : f.enVisitorEtiquette,
    })),
    cuisines: seed.cuisines.map((c) => ({
      slug: c.slug,
      courseType: c.courseType,
      dietaryClassification: c.dietaryClassification,
      dishName: locale === 'hi' ? c.hiDishName : c.enDishName,
      description: locale === 'hi' ? c.hiDescription : c.enDescription,
      whereCommonlyFound: locale === 'hi' ? c.hiWhereFound : c.enWhereFound,
    })),
    seasonalWindows: seed.seasonalWindows.map((w) => ({
      month_start: w.monthStart,
      month_end: w.monthEnd,
      suitability: w.suitability,
      summary_en: w.enSummary,
      summary_hi: w.hiSummary,
    })),
    relatedDestinations: seed.relatedSlugs
      .map((rel) => {
        const target = DEST_BY_SLUG.get(rel.targetSlug);
        if (!target || target.cmsStatus !== 'published') return null;
        return {
          slug: target.slug,
          relationship_type: rel.relationshipType,
          approx_distance_km: rel.approxDistanceKm,
          name: locale === 'hi' ? target.hi.name : target.en.name,
        };
      })
      .filter((r): r is NonNullable<typeof r> => Boolean(r)),
    sources: [
      {
        title: 'UNESCO World Heritage List & State Tourism Advisories',
        publisher: 'UNESCO / State Tourism Directories',
        source_type: 'unesco',
        url: 'https://whc.unesco.org/en/statesparties/in',
        reliability_tier: 'official',
      },
    ],
    dailyBudgetBenchmarksInr: {
      budget: seed.dailyBudgetBenchmarksInr.budget,
      midrange: seed.dailyBudgetBenchmarksInr.midrange,
      comfort: seed.dailyBudgetBenchmarksInr.comfort,
      note:
        locale === 'hi'
          ? seed.dailyBudgetBenchmarksInr.noteHi
          : seed.dailyBudgetBenchmarksInr.noteEn,
    },
  };
}

function jsonOk<T>(data: T): Response {
  const body: ApiResponse<T> = {
    success: true,
    data,
    meta: {
      requestId: 'embedded-catalog',
      timestamp: new Date().toISOString(),
      version: 'v1',
    },
  };
  return Response.json(body, {
    status: 200,
    headers: { 'x-safarnama-data-source': 'embedded-catalog' },
  });
}

function getMapConfig(): MapClientConfigDto {
  return {
    provider: 'none',
    styleUrl: '',
    useEmbeddedVectorBasemap: true,
    attributionText: '© Safarnama Cartography',
    defaultCenter: { lat: 22.3511, lng: 78.6677 },
    defaultZoom: 4.3,
    tilePolicyNote: 'Official GoI-aligned vector SVG India atlas active.',
  };
}

function estimateRoute(params: URLSearchParams): RouteEstimateDto | null {
  const originLat = parseFloatParam(params.get('originLat'));
  const originLng = parseFloatParam(params.get('originLng'));
  const destLat = parseFloatParam(params.get('destLat'));
  const destLng = parseFloatParam(params.get('destLng'));
  if (
    originLat === undefined ||
    originLng === undefined ||
    destLat === undefined ||
    destLng === undefined
  ) {
    return null;
  }

  const modeRaw = params.get('mode');
  const mode: TransportPreference =
    modeRaw === 'flight_assisted' || modeRaw === 'road_self' ? modeRaw : 'rail_road';
  const origin = { lat: originLat, lng: originLng };
  const destination = { lat: destLat, lng: destLng };
  const straightKm = Math.max(1, haversineKm(origin, destination));

  let detourFactor = 1.28;
  let avgSpeedKmh = 54;
  let terminalOverheadMin = 20;
  let assumptionNote =
    'Estimated overland rail/highway corridor using 1.28× terrain factor. Not live traffic.';

  if (mode === 'flight_assisted' && straightKm > 320) {
    detourFactor = 1.06;
    avgSpeedKmh = 640;
    terminalOverheadMin = 150;
    assumptionNote = 'Estimated air corridor + 150 min airport transit overhead.';
  } else if (mode === 'road_self') {
    detourFactor = 1.32;
    avgSpeedKmh = 48;
    terminalOverheadMin = 15;
    assumptionNote = 'Estimated highway drive using 1.32× winding factor and 48 km/h average.';
  }

  const distanceKm = Math.max(1, Math.round(straightKm * detourFactor));
  const estimatedDurationMinutes = Math.max(
    10,
    Math.round((distanceKm / avgSpeedKmh) * 60) + (straightKm > 15 ? terminalOverheadMin : 0),
  );

  return {
    origin,
    destination,
    mode,
    distanceKm,
    estimatedDurationMinutes,
    providerName: 'safarnama-corridor-estimator',
    isLiveTraffic: false,
    isEstimated: true,
    assumptionNote,
  };
}

export function resolveCatalogFallback(url: URL, method: string): Response | null {
  if (method.toUpperCase() !== 'GET') return null;

  const marker = '/api/v1/';
  const idx = url.pathname.indexOf(marker);
  if (idx === -1) return null;

  const subPath = url.pathname.slice(idx + marker.length).replace(/\/+$/, '');
  const sp = url.searchParams;
  const locale = resolveLocaleParam(sp.get('locale'));

  if (subPath === 'maps/config') {
    return jsonOk(getMapConfig());
  }

  if (subPath === 'maps/route-estimate') {
    const est = estimateRoute(sp);
    return est ? jsonOk(est) : null;
  }

  if (subPath === 'categories') {
    const cats: TourismCategoryDto[] = CATALOG.categories.map((c) => ({
      id: `catalog-cat-${c.slug}`,
      slug: c.slug,
      labelEn: c.labelEn,
      labelHi: c.labelHi,
      descriptionEn: c.descriptionEn,
      descriptionHi: c.descriptionHi,
    }));
    return jsonOk(cats);
  }

  if (subPath === 'regions') {
    return jsonOk(
      CATALOG.regions.map((r) => ({
        id: `catalog-region-${r.slug}`,
        slug: r.slug,
        nameEn: r.nameEn,
        nameHi: r.nameHi,
        descriptionEn: r.descriptionEn,
        descriptionHi: r.descriptionHi,
      })),
    );
  }

  if (subPath === 'states') {
    const type = sp.get('type');
    const region = sp.get('region');
    const q = sp.get('q')?.trim().toLowerCase();
    const page = parseIntParam(sp.get('page'), 1, 1, 50);
    const limit = parseIntParam(sp.get('limit'), 50, 1, 100);

    const filtered = CATALOG.states
      .filter((st) => {
        if (type && st.territoryType !== type) return false;
        if (region && st.region !== region) return false;
        if (q) {
          const hay =
            `${st.nameEn} ${st.nameHi} ${st.capitalEn} ${st.code} ${st.highlightsEn}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        a.territoryType !== b.territoryType
          ? a.territoryType.localeCompare(b.territoryType)
          : a.nameEn.localeCompare(b.nameEn),
      );

    const total = filtered.length;
    const start = (page - 1) * limit;
    const items: StateSummaryDto[] = filtered.slice(start, start + limit).map((st) => ({
      id: `catalog-state-${st.code.toLowerCase()}`,
      code: st.code,
      territoryType: st.territoryType,
      region: st.region,
      nameEn: st.nameEn,
      nameHi: st.nameHi,
      capitalEn: st.capitalEn,
      capitalHi: st.capitalHi,
      highlightsEn: st.highlightsEn,
      highlightsHi: st.highlightsHi,
      centroid: st.centroid,
      publishedDestinationCount: PUBLISHED_COUNT_BY_STATE.get(st.code) ?? 0,
    }));

    const payload: PaginatedResult<StateSummaryDto> = {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
    return jsonOk(payload);
  }

  if (subPath === 'destinations/nearby') {
    const lat = parseFloatParam(sp.get('lat'));
    const lng = parseFloatParam(sp.get('lng'));
    if (lat === undefined || lng === undefined) return null;
    const radiusKm = parseFloatParam(sp.get('radiusKm')) ?? 600;
    const limit = parseIntParam(sp.get('limit'), 6, 1, 50);
    const excludeSlug = sp.get('excludeSlug') ?? undefined;

    const nearby = CATALOG.destinations
      .filter((d) => d.cmsStatus === 'published' && d.slug !== excludeSlug)
      .map((d) => ({
        seed: d,
        distanceKm: haversineKm({ lat, lng }, d.coordinates),
      }))
      .filter((e) => e.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, limit)
      .map((e) => mapSummary(e.seed, locale, e.distanceKm));

    return jsonOk(nearby);
  }

  if (subPath === 'destinations') {
    const stateCode = sp.get('stateCode')?.toUpperCase();
    const region = sp.get('region');
    const category = sp.get('category');
    const season = sp.get('season');
    const q = sp.get('q')?.trim().toLowerCase();
    const minLat = parseFloatParam(sp.get('minLat'));
    const minLng = parseFloatParam(sp.get('minLng'));
    const maxLat = parseFloatParam(sp.get('maxLat'));
    const maxLng = parseFloatParam(sp.get('maxLng'));
    const hasBbox =
      minLat !== undefined && minLng !== undefined && maxLat !== undefined && maxLng !== undefined;
    const page = parseIntParam(sp.get('page'), 1, 1, 50);
    const limit = parseIntParam(sp.get('limit'), 24, 1, 150);

    const filtered = CATALOG.destinations.filter((dest) => {
      if (dest.cmsStatus !== 'published') return false;
      if (stateCode && dest.stateCode !== stateCode) return false;
      if (region && dest.regionSlug !== region) return false;
      if (category && !dest.categorySlugs.includes(category)) return false;
      if (season && !seasonMatchesMonths(season, dest.seasonalWindows)) return false;
      if (hasBbox) {
        if (
          dest.coordinates.lat < minLat ||
          dest.coordinates.lat > maxLat ||
          dest.coordinates.lng < minLng ||
          dest.coordinates.lng > maxLng
        ) {
          return false;
        }
      }
      if (q) {
        const st = STATE_BY_CODE.get(dest.stateCode.toUpperCase());
        const attractionText = dest.attractions.map((a) => `${a.enName} ${a.hiName}`).join(' ');
        const hay =
          `${dest.en.name} ${dest.en.tagline} ${dest.en.overview} ${dest.en.gettingThere} ${dest.en.historySummary} ${dest.hi.name} ${dest.hi.tagline} ${st?.nameEn ?? ''} ${st?.nameHi ?? ''} ${dest.nearestRailwayStation} ${dest.nearestAirport} ${attractionText} ${dest.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const total = filtered.length;
    const start = (page - 1) * limit;
    const payload: PaginatedResult<DestinationSummaryDto> = {
      items: filtered.slice(start, start + limit).map((d) => mapSummary(d, locale)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
    return jsonOk(payload);
  }

  if (subPath.startsWith('destinations/')) {
    const slug = decodeURIComponent(subPath.slice('destinations/'.length));
    const detail = mapDetail(slug, locale);
    return detail ? jsonOk(detail) : null;
  }

  if (subPath === 'attractions') {
    const destinationSlug = sp.get('destinationSlug');
    const stateCode = sp.get('stateCode')?.toUpperCase();
    const kind = sp.get('kind');
    const q = sp.get('q')?.trim().toLowerCase();
    const lat = parseFloatParam(sp.get('lat'));
    const lng = parseFloatParam(sp.get('lng'));
    const radiusKm = parseFloatParam(sp.get('radiusKm')) ?? 1000;
    const hasSpatial = lat !== undefined && lng !== undefined;
    const page = parseIntParam(sp.get('page'), 1, 1, 50);
    const limit = parseIntParam(sp.get('limit'), 50, 1, 150);

    const all: AttractionSummaryDto[] = [];
    for (const dest of CATALOG.destinations) {
      if (dest.cmsStatus !== 'published') continue;
      if (destinationSlug && dest.slug !== destinationSlug) continue;
      if (stateCode && dest.stateCode !== stateCode) continue;

      for (const attr of dest.attractions) {
        if (attr.cmsStatus !== 'published') continue;
        if (kind && attr.kind !== kind) continue;
        const name = locale === 'hi' ? attr.hiName : attr.enName;
        const summary = locale === 'hi' ? attr.hiSummary : attr.enSummary;
        if (q) {
          const hay =
            `${attr.enName} ${attr.enSummary} ${attr.hiName} ${attr.hiSummary}`.toLowerCase();
          if (!hay.includes(q)) continue;
        }
        let distanceKm: number | undefined;
        if (hasSpatial) {
          distanceKm = haversineKm({ lat, lng }, attr.coordinates);
          if (distanceKm > radiusKm) continue;
        }
        all.push({
          id: `catalog-attr-${attr.slug}`,
          slug: attr.slug,
          destinationSlug: dest.slug,
          attractionKind: attr.kind,
          coordinates: attr.coordinates,
          ...(distanceKm !== undefined ? { distanceKm } : {}),
          suggestedDurationMinutes: attr.suggestedDurationMinutes,
          entryFeeVerified: false,
          entryFeeIndianInr: null,
          entryFeeForeignInr: null,
          confidenceLevel: attr.confidenceLevel,
          locale,
          name,
          summary,
        });
      }
    }

    if (hasSpatial) {
      all.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    } else {
      all.sort((a, b) => a.slug.localeCompare(b.slug));
    }

    const total = all.length;
    const start = (page - 1) * limit;
    const payload: PaginatedResult<AttractionSummaryDto> = {
      items: all.slice(start, start + limit),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
    return jsonOk(payload);
  }

  if (subPath === 'virtual/scenes') {
    return jsonOk(EMBEDDED_VIRTUAL_SCENES);
  }

  return null;
}

function shouldFallbackFromPayload(url: URL, data: unknown): boolean {
  const path = url.pathname;
  const sp = url.searchParams;
  const isUnfiltered =
    !sp.get('q') &&
    !sp.get('stateCode') &&
    !sp.get('category') &&
    !sp.get('region') &&
    !sp.get('season') &&
    !sp.get('minLat');

  if (typeof data !== 'object' || data === null || !('data' in data)) {
    return false;
  }

  const inner = (data as { data?: unknown }).data;
  if (path.endsWith('/api/v1/destinations') && isUnfiltered) {
    const items = (inner as { items?: unknown[] } | null)?.items;
    if (Array.isArray(items) && items.length < 20) {
      return true;
    }
  }
  if (path.endsWith('/api/v1/states') && isUnfiltered) {
    const items = (inner as { items?: unknown[] } | null)?.items;
    if (Array.isArray(items) && items.length === 0) {
      return true;
    }
  }
  return false;
}

export async function fetchWithCatalogFallback(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  const url = new URL(rawUrl);
  const method = (init?.method ?? 'GET').toUpperCase();

  const shouldTryFallback = method === 'GET';
  const fallbackOnMiss = () => (shouldTryFallback ? resolveCatalogFallback(url, method) : null);

  try {
    const upstream = await fetch(input, {
      ...init,
      signal: init?.signal ?? AbortSignal.timeout(3500),
    });

    if (upstream.status >= 500 || upstream.status === 404) {
      const fb = fallbackOnMiss();
      if (fb) return fb;
    }

    if (upstream.ok && shouldTryFallback && url.pathname.includes('/api/v1/')) {
      const contentType = upstream.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        const clone = upstream.clone();
        const json = await clone.json().catch(() => null);
        if (shouldFallbackFromPayload(url, json)) {
          const fb = fallbackOnMiss();
          if (fb) return fb;
        }
      }
    }

    return upstream;
  } catch {
    const fb = fallbackOnMiss();
    if (fb) return fb;
    throw new Error('Upstream API unreachable and no embedded catalog fallback matched.');
  }
}
