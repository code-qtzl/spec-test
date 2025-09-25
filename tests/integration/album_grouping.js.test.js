import { describe, it, expect, beforeEach } from 'vitest';
import { AlbumService } from '../../src/services/AlbumService.js';
import { DatabaseService } from '../../src/services/DatabaseService.js';

describe('Album Creation and Date Grouping', () => {
  let albumService;
  let databaseService;

  beforeEach(async () => {
    // Initialize in-memory database for testing
    databaseService = new DatabaseService(':memory:');
    await databaseService.initialize();
    albumService = new AlbumService(databaseService);
  });

  it('should create albums grouped by date', async () => {
    // Mock photos with different dates
    const photos = [
      {
        file_path: '/path/to/photo1.jpg',
        date_taken: '2025-09-25T10:00:00Z',
        file_name: 'photo1.jpg',
      },
      {
        file_path: '/path/to/photo2.jpg',
        date_taken: '2025-09-25T15:00:00Z',
        file_name: 'photo2.jpg',
      },
      {
        file_path: '/path/to/photo3.jpg',
        date_taken: '2025-08-15T12:00:00Z',
        file_name: 'photo3.jpg',
      },
    ];

    // Create albums from photos
    const albums = await albumService.createAlbumsFromPhotos(photos);

    // Should create 2 albums (September and August)
    expect(albums).toHaveLength(2);
    
    // Check September album
    const septemberAlbum = albums.find(a => a.date_group === '2025-09');
    expect(septemberAlbum).toBeDefined();
    expect(septemberAlbum.title).toContain('September 2025');
    expect(septemberAlbum.photo_count).toBe(2);

    // Check August album
    const augustAlbum = albums.find(a => a.date_group === '2025-08');
    expect(augustAlbum).toBeDefined();
    expect(augustAlbum.title).toContain('August 2025');
    expect(augustAlbum.photo_count).toBe(1);
  });

  it('should handle photos without date metadata', async () => {
    const photos = [
      {
        file_path: '/path/to/photo_no_date.jpg',
        date_taken: null,
        file_name: 'photo_no_date.jpg',
      },
    ];

    const albums = await albumService.createAlbumsFromPhotos(photos);

    // Should create an "Unknown Date" album
    expect(albums).toHaveLength(1);
    expect(albums[0].title).toContain('Unknown Date');
    expect(albums[0].date_group).toBe('unknown');
  });

  it('should assign proper display order to albums', async () => {
    const photos = [
      {
        file_path: '/path/to/old.jpg',
        date_taken: '2024-01-01T10:00:00Z',
        file_name: 'old.jpg',
      },
      {
        file_path: '/path/to/new.jpg',
        date_taken: '2025-09-25T10:00:00Z',
        file_name: 'new.jpg',
      },
    ];

    const albums = await albumService.createAlbumsFromPhotos(photos);
    
    // Newer albums should have lower display_order (appear first)
    const sortedAlbums = albums.sort((a, b) => a.display_order - b.display_order);
    expect(sortedAlbums[0].date_group).toBe('2025-09');
    expect(sortedAlbums[1].date_group).toBe('2024-01');
  });
});