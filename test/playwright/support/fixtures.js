/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

/**
 * What the backend answers, made up. The shapes follow the real routes (taken from a running
 * instance, values replaced); only the fields the interface reads are filled. Nothing here comes
 * from a real installation.
 */

const NOW = Date.UTC(2027, 0, 1, 12, 0, 0);
const DAY = 24 * 60 * 60 * 1000;

export const USER = Object.freeze({ userId: 'user-admin', username: 'admin', isAdmin: true });
export const PASSWORD = 'e2e-password';

export const JOBS = [
  {
    id: 'job-berlin',
    userId: USER.userId,
    enabled: true,
    name: 'Berlin rent',
    blacklist: [],
    excludedLocations: [],
    provider: [
      { id: 'immoscout', name: 'ImmoScout24', url: 'https://www.immobilienscout24.de/Suche/de/berlin/wohnung-mieten' },
    ],
    shared_with_user: [],
    notificationAdapter: [],
    spatialFilter: null,
    specFilter: { minSize: null, maxPrice: 1500, minRooms: null },
    commuteFilter: null,
    marketFilter: null,
    priceChangeThreshold: null,
    paging: null,
    dealType: 'rent',
    lastRunAt: NOW - 10 * 60 * 1000,
    numberOfFoundListings: 408,
    running: false,
    isOnlyShared: false,
  },
  {
    id: 'job-potsdam',
    userId: USER.userId,
    enabled: true,
    name: 'Potsdam buy',
    blacklist: [],
    excludedLocations: [],
    provider: [
      {
        id: 'kleinanzeigen',
        name: 'Kleinanzeigen',
        url: 'https://www.kleinanzeigen.de/s-wohnung-kaufen/potsdam/c196l3849',
      },
    ],
    shared_with_user: [],
    notificationAdapter: [],
    spatialFilter: null,
    specFilter: null,
    commuteFilter: null,
    marketFilter: null,
    priceChangeThreshold: null,
    paging: null,
    dealType: 'buy',
    lastRunAt: NOW - 20 * 60 * 1000,
    numberOfFoundListings: 12,
    running: false,
    isOnlyShared: false,
  },
  {
    id: 'job-paused',
    userId: USER.userId,
    enabled: false,
    name: 'Paused search',
    blacklist: [],
    excludedLocations: [],
    provider: [{ id: 'immobilienDe', name: 'Immobilien.de', url: 'https://www.immobilien.de/suche' }],
    shared_with_user: [],
    notificationAdapter: [],
    spatialFilter: null,
    specFilter: null,
    commuteFilter: null,
    marketFilter: null,
    priceChangeThreshold: null,
    paging: null,
    dealType: 'rent',
    lastRunAt: 0,
    numberOfFoundListings: 0,
    running: false,
    isOnlyShared: false,
  },
];

export const PROVIDERS = [
  {
    id: 'immoscout',
    name: 'ImmoScout24',
    baseUrl: 'https://www.immobilienscout24.de',
    hosts: ['www.immobilienscout24.de'],
    countries: ['de'],
    currency: 'EUR',
    addByUrl: true,
    pagesConfigurable: true,
  },
  {
    id: 'kleinanzeigen',
    name: 'Kleinanzeigen',
    baseUrl: 'https://www.kleinanzeigen.de',
    hosts: ['www.kleinanzeigen.de'],
    countries: ['de'],
    currency: 'EUR',
    addByUrl: true,
    pagesConfigurable: true,
  },
  {
    id: 'immobilienDe',
    name: 'Immobilien.de',
    baseUrl: 'https://www.immobilien.de',
    hosts: ['www.immobilien.de'],
    countries: ['de'],
    currency: 'EUR',
    addByUrl: false,
    pagesConfigurable: true,
  },
];

const LATEST = [
  {
    id: 'l-1',
    title: 'Bright 2-room flat with balcony',
    address: 'Musterstraße 1, 10115 Berlin',
    price: 1180,
    size: 62,
    rooms: 2,
    provider: 'immoscout',
  },
  {
    id: 'l-2',
    title: 'Quiet 3-room flat near the park',
    address: 'Beispielweg 7, 10437 Berlin',
    price: 1450,
    size: 81,
    rooms: 3,
    provider: 'immoscout',
  },
  {
    id: 'l-3',
    title: 'Small studio',
    address: '14467 Potsdam',
    price: 690,
    size: 31,
    rooms: 1,
    provider: 'kleinanzeigen',
  },
].map((listing, i) => ({
  currency: 'EUR',
  price_per_sqm: Math.round((listing.price / listing.size) * 100) / 100,
  image_url: null,
  created_at: NOW - (i + 1) * 8 * 60 * 1000,
  job_id: 'job-berlin',
  market_median_sqm: null,
  market_sample_size: null,
  market_radius_km: null,
  rent_median_sqm: null,
  rent_sample_size: null,
  rent_radius_km: null,
  ...listing,
}));

export const DASHBOARD = {
  general: { interval: 30, lastRun: NOW - 10 * 60 * 1000, nextRun: NOW + 20 * 60 * 1000 },
  kpis: {
    totalJobs: JOBS.length,
    totalListings: 753,
    numberOfListings: 753,
    numberOfActiveListings: 408,
    medianPriceOfListings: 1000,
    currency: 'EUR',
    medianPriceSampleSize: 752,
    medianPricePerSqm: { dealType: 'rent', value: 14.1, sampleSize: 752 },
  },
  trend: {
    perDay: Array.from({ length: 14 }, (_, i) => ({
      date: new Date(NOW - (13 - i) * DAY).toISOString().slice(0, 10),
      count: (i * 7) % 23,
    })),
    thisWeek: 75,
    previousWeek: 0,
    changePct: null,
  },
  pie: { labels: ['immoscout', 'kleinanzeigen', 'immobilienDe'], values: [50, 33, 17] },
  latest: LATEST,
  jobActivity: Object.fromEntries(JOBS.map((job, i) => [job.id, { perDay: Array(14).fill(i), total: 14 * i }])),
};

export const GENERAL_SETTINGS = {
  interval: 30,
  port: 9998,
  workingHours: { from: '', to: '' },
  demoMode: false,
  analyticsEnabled: false,
  provider_details: [],
  baseUrl: '',
  listingRetentionDays: 14,
  priceTrackingEnabled: false,
  connectivityEnabled: false,
  connectivitySources: {},
  poiEnabled: false,
  sessionTTL: 30,
  proxyAuthEnabled: false,
  maxImagesPerListing: 20,
  imageCacheRetentionDays: 60,
  debug_logging_enabled: false,
  listingAttachmentMaxMb: 10,
  listingAttachmentMaxPerListing: 20,
  // A settled choice: a pending one puts the first-run database card over every page.
  database: { client: 'sqlite', choicePending: false },
};

export const VERSION = { newVersion: false, checked: true, localFredyVersion: '0.0.0-e2e' };

/** @param {'dark'|'light'} theme */
export function userSettings(theme) {
  return {
    theme,
    language: 'en',
    news_last_seen_version: VERSION.localFredyVersion,
    update_notice_seen_version: VERSION.localFredyVersion,
    provider_details: [],
    onboarding_tour: { status: 'done' },
    listing_deletion_preference: { skipPrompt: false, hardDelete: false },
  };
}

export const FINANCE_SUMMARY = {
  isComplete: false,
  rentComplete: false,
  completeByCountry: { de: false },
  anyComplete: false,
  country: 'de',
  ruleCountries: ['de'],
  thresholds: { buy: null, rent: null },
  thresholdsByCountry: { de: { buy: null, rent: null } },
  budget: null,
  profile: null,
};

export const LISTINGS_TABLE = {
  totalNumber: LATEST.length,
  page: 1,
  result: LATEST.map((listing) => ({
    ...listing,
    link: `https://example.com/${listing.id}`,
    is_active: 1,
    job_name: 'Berlin rent',
    distances: null,
  })),
  availableProviders: PROVIDERS.map(({ id, name }) => ({ id, name })),
  currencies: ['EUR'],
};
