import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AlbumService } from '../../src/services/AlbumService.js';

describe('Album Persistence', () => {
  let albumService;
  let mockDatabaseService;

  beforeEach(() => {
    // Mock database service
    mockDatabaseService = {
      insertAlbum: vi.fn().mockResolvedValue({ id: 1 }),
      updateAlbum: vi.fn().mockResolvedValue(true),
      deleteAlbum: vi.fn().mockResolvedValue(true),
      getAlbums: vi.fn().mockResolvedValue([]),
      getAlbumById: vi.fn().mockResolvedValue(null),
      updateAlbumDisplayOrder: vi.fn().mockResolvedValue(true),
      getPhotosByAlbumId: vi.fn().mockResolvedValue([]),
      addPhotoToAlbum: vi.fn().mockResolvedValue(true),
      removePhotoFromAlbum: vi.fn().mockResolvedValue(true),
      beginTransaction: vi.fn(),
      commitTransaction: vi.fn(),
      rollbackTransaction: vi.fn(),
    };

    albumService = new AlbumService(mockDatabaseService);
  });

  it('should save album to database', async () => {
    const albumData = {
      title: 'September 2025',
      date_group: '2025-09',
      display_order: 0,
      photo_count: 5,
    };

    const result = await albumService.createAlbum(albumData);

    expect(mockDatabaseService.insertAlbum).toHaveBeenCalledWith(albumData);
    expect(result).toMatchObject({ id: 1 });
  });

  it('should update existing album', async () => {
    const albumId = 1;
    const updates = {
      title: 'Updated Title',
      photo_count: 10,
    };

    await albumService.updateAlbum(albumId, updates);

    expect(mockDatabaseService.updateAlbum).toHaveBeenCalledWith(
      albumId,
      updates
    );
  });

  it('should delete album from database', async () => {
    const albumId = 1;

    await albumService.deleteAlbum(albumId);

    expect(mockDatabaseService.deleteAlbum).toHaveBeenCalledWith(albumId);
  });

  it('should retrieve all albums ordered by display_order', async () => {
    const mockAlbums = [
      { id: 1, title: 'Album 1', display_order: 0 },
      { id: 2, title: 'Album 2', display_order: 1 },
    ];

    mockDatabaseService.getAlbums.mockResolvedValue(mockAlbums);

    const albums = await albumService.getAlbums();

    expect(mockDatabaseService.getAlbums).toHaveBeenCalled();
    expect(albums).toEqual(mockAlbums);
  });

  it('should update album display order', async () => {
    const orderUpdates = [
      { id: 2, display_order: 0 },
      { id: 1, display_order: 1 },
    ];

    await albumService.updateAlbumOrder(orderUpdates);

    expect(mockDatabaseService.updateAlbumDisplayOrder).toHaveBeenCalledWith(
      orderUpdates
    );
  });

  it('should handle database errors gracefully', async () => {
    mockDatabaseService.insertAlbum.mockRejectedValue(
      new Error('Database error')
    );

    const albumData = { title: 'Test Album' };

    await expect(albumService.createAlbum(albumData)).rejects.toThrow(
      'Database error'
    );
  });

  it('should validate album data before saving', async () => {
    const invalidAlbumData = {
      // Missing required title
      date_group: '2025-09',
    };

    await expect(albumService.createAlbum(invalidAlbumData)).rejects.toThrow(
      'Album title is required'
    );
  });

  it('should generate unique date group keys', () => {
    const testDates = [
      new Date('2025-09-25T10:00:00Z'),
      new Date('2025-08-15T15:30:00Z'),
      new Date('2024-12-31T23:59:59Z'),
    ];

    const dateGroups = testDates.map((date) =>
      albumService.generateDateGroup(date)
    );

    expect(dateGroups).toEqual(['2025-09', '2025-08', '2024-12']);
  });

  it('should calculate display order for new albums', async () => {
    const existingAlbums = [{ display_order: 0 }, { display_order: 1 }];

    mockDatabaseService.getAlbums.mockResolvedValue(existingAlbums);

    const newOrder = await albumService.getNextDisplayOrder();

    expect(newOrder).toBe(2);
  });

  it('should handle album merging when date groups match', async () => {
    const existingAlbum = {
      id: 1,
      title: 'September 2025',
      date_group: '2025-09',
      photo_count: 5,
    };

    mockDatabaseService.getAlbumById.mockResolvedValue(existingAlbum);

    const newPhotos = [
      { date_taken: '2025-09-25T10:00:00Z' },
      { date_taken: '2025-09-26T10:00:00Z' },
    ];

    await albumService.addPhotosToAlbum(existingAlbum.id, newPhotos);

    expect(mockDatabaseService.updateAlbum).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        photo_count: 7, // 5 + 2 new photos
      })
    );
  });

  it('should maintain data consistency during batch operations', async () => {
    const albums = [
      { title: 'Album 1', date_group: '2025-09' },
      { title: 'Album 2', date_group: '2025-08' },
    ];

    // Mock transaction behavior
    mockDatabaseService.beginTransaction = vi.fn();
    mockDatabaseService.commitTransaction = vi.fn();
    mockDatabaseService.rollbackTransaction = vi.fn();

    await albumService.createMultipleAlbums(albums);

    expect(mockDatabaseService.beginTransaction).toHaveBeenCalled();
    expect(mockDatabaseService.commitTransaction).toHaveBeenCalled();
  });
});
