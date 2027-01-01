/*
 * Copyright (c) 2026 by Christian Kellner.
 * Licensed under Apache-2.0 with Commons Clause and Attribution/Naming Clause
 */

import { vi, describe, it, expect, beforeEach } from 'vitest';
import { imageIdFor } from '../../lib/services/images/imageIds.js';

/**
 * What this fork adds on top of upstream's gallery storage (`listing_media`, migration 48): the
 * operator's `maxImagesPerListing` cap, and the ids the image proxy and its disk cache know a
 * picture by. Runs on the migrated test database, whose connection has `foreign_keys` on as the
 * app's driver does, so `ON DELETE CASCADE` disposes of a deleted listing's gallery.
 */
describe('listing images', async () => {
  let db;
  let listingsStorage;
  let media;

  beforeEach(async () => {
    vi.resetModules();
    const { addJobs, createTestDb } = await import('../helpers/testDb.js');
    db = await createTestDb();
    await addJobs('job-1');

    vi.doMock('../../lib/services/similarity-check/similarityCache.js', () => ({ removeEntry: vi.fn() }));
    media = await import('../../lib/services/storage/listingMediaStorage.js');
    listingsStorage = await import('../../lib/services/storage/listingsStorage.js');
  });

  const listing = (hash, overrides = {}) => ({
    id: hash,
    price: 1000,
    currency: 'EUR',
    size: 60,
    rooms: 2,
    title: `Flat ${hash}`,
    image: 'https://cdn.example.com/0.jpg',
    description: 'nice',
    address: 'Hauptstrasse 1',
    link: `https://example.com/${hash}`,
    ...overrides,
  });

  const urls = (count, from = 0) => Array.from({ length: count }, (_, i) => `https://cdn.example.com/${from + i}.jpg`);
  // The gallery as stored: without the cover, which `image_url` keeps.
  const galleryOf = async (listingId) =>
    (await media.getListingGallery(listingId, 'https://cdn.example.com/0.jpg')).map((i) => i.url);

  it('stores the pictures after the cover, in order', async () => {
    const listings = [listing('hash-1', { images: urls(3) })];
    await listingsStorage.storeListings('job-1', 'immowelt', listings);

    expect(await galleryOf(listings[0].id)).toEqual(urls(2, 1));
  });

  it('caps the gallery at the configured maximum', async () => {
    const listings = [listing('hash-1', { images: urls(5) })];
    await listingsStorage.storeListings('job-1', 'immowelt', listings, { maxImagesPerListing: 3 });

    // Three pictures in all: the cover and the two after it.
    expect(await galleryOf(listings[0].id)).toEqual(urls(2, 1));
  });

  it('defaults the cap when the caller does not pass one', async () => {
    const listings = [listing('hash-1', { images: urls(25) })];
    await listingsStorage.storeListings('job-1', 'immowelt', listings);

    expect(await galleryOf(listings[0].id)).toHaveLength(19);
  });

  it('stores nothing for a listing without an images array', async () => {
    const listings = [listing('hash-1')];
    await listingsStorage.storeListings('job-1', 'immowelt', listings);

    expect(await galleryOf(listings[0].id)).toEqual([]);
  });

  describe('getImageById', () => {
    const stored = async () => {
      const listings = [listing('hash-1', { images: urls(3) })];
      await listingsStorage.storeListings('job-1', 'immowelt', listings);
      return listings[0].id;
    };

    it('finds the cover and every stored picture by the id the proxy hands out', async () => {
      const id = await stored();

      for (const url of urls(3)) {
        expect(await listingsStorage.getImageById(imageIdFor(id, url))).toEqual({
          id: imageIdFor(id, url),
          listing_id: id,
          url,
        });
      }
    });

    it('does not know a picture the listing never had', async () => {
      const id = await stored();

      expect(await listingsStorage.getImageById(imageIdFor(id, 'https://cdn.example.com/other.jpg'))).toBeNull();
    });

    it('does not know an id that names no listing, or is not an id at all', async () => {
      await stored();

      expect(await listingsStorage.getImageById(imageIdFor('no-such-listing', urls(1)[0]))).toBeNull();
      expect(await listingsStorage.getImageById('no-such-image')).toBeNull();
      expect(await listingsStorage.getImageById('')).toBeNull();
    });

    it('cannot be pointed at another listing by splicing ids together', async () => {
      const first = await stored();
      const second = [listing('hash-2', { images: urls(2, 100), image: 'https://cdn.example.com/100.jpg' })];
      await listingsStorage.storeListings('job-1', 'immowelt', second);

      expect(await listingsStorage.getImageById(imageIdFor(first, 'https://cdn.example.com/101.jpg'))).toBeNull();
    });
  });

  it('deletes a listing gallery along with it (cascade)', async () => {
    const listings = [listing('hash-1', { images: urls(3) })];
    await listingsStorage.storeListings('job-1', 'immowelt', listings);
    expect(await galleryOf(listings[0].id)).toHaveLength(2);

    await listingsStorage.deleteListingsById([listings[0].id], true);

    expect(await galleryOf(listings[0].id)).toEqual([]);
    expect(await db.get('SELECT 1 FROM listing_media WHERE listing_id = ?', [listings[0].id])).toBeFalsy();
    expect(await db.get('SELECT 1 FROM listings WHERE id = ?', [listings[0].id])).toBeFalsy();
  });
});
