import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PhotoTile } from '../../src/components/PhotoTile.js';
import { AlbumView } from '../../src/components/AlbumView.js';

describe('Photo Tile Display Within Albums', () => {
  let albumView;
  let mockContainer;

  beforeEach(() => {
    // Mock DOM container
    mockContainer = {
      innerHTML: '',
      appendChild: vi.fn(),
      querySelector: vi.fn(),
      querySelectorAll: vi.fn().mockReturnValue([]),
    };

    // Mock global document
    global.document = {
      createElement: vi.fn().mockReturnValue({
        classList: { add: vi.fn(), remove: vi.fn() },
        addEventListener: vi.fn(),
        dataset: {},
        style: {},
      }),
      querySelector: vi.fn().mockReturnValue(mockContainer),
    };

    albumView = new AlbumView(mockContainer);
  });

  it('should display photos in a tile grid layout', async () => {
    const mockPhotos = [
      {
        id: 1,
        file_path: '/path/to/photo1.jpg',
        file_name: 'photo1.jpg',
        thumbnail_path: '/thumbnails/photo1_thumb.jpg',
      },
      {
        id: 2,
        file_path: '/path/to/photo2.jpg',
        file_name: 'photo2.jpg',
        thumbnail_path: '/thumbnails/photo2_thumb.jpg',
      },
    ];

    await albumView.displayPhotos(mockPhotos);

    // Should create photo tile components
    expect(mockContainer.appendChild).toHaveBeenCalledTimes(2);
  });

  it('should create photo tile with proper structure', () => {
    const photo = {
      id: 1,
      file_path: '/path/to/photo1.jpg',
      file_name: 'photo1.jpg',
      thumbnail_path: '/thumbnails/photo1_thumb.jpg',
      width: 1920,
      height: 1080,
    };

    const tile = new PhotoTile(photo);
    const element = tile.createElement();

    expect(element.classList.add).toHaveBeenCalledWith('photo-tile');
    expect(element.dataset.photoId).toBe('1');
  });

  it('should handle photo selection', () => {
    const photo = {
      id: 1,
      file_path: '/path/to/photo1.jpg',
      file_name: 'photo1.jpg',
    };

    const tile = new PhotoTile(photo);
    const mockElement = { classList: { toggle: vi.fn() } };
    
    tile.toggleSelection(mockElement);

    expect(mockElement.classList.toggle).toHaveBeenCalledWith('selected');
  });

  it('should display photo metadata on hover', async () => {
    const photo = {
      id: 1,
      file_path: '/path/to/photo1.jpg',
      file_name: 'photo1.jpg',
      width: 1920,
      height: 1080,
      date_taken: '2025-09-25T10:00:00Z',
    };

    const tile = new PhotoTile(photo);
    const tooltipData = tile.getTooltipData();

    expect(tooltipData).toContain('photo1.jpg');
    expect(tooltipData).toContain('1920x1080');
    expect(tooltipData).toContain('2025-09-25');
  });

  it('should handle missing thumbnails gracefully', () => {
    const photo = {
      id: 1,
      file_path: '/path/to/photo1.jpg',
      file_name: 'photo1.jpg',
      thumbnail_path: null,
    };

    const tile = new PhotoTile(photo);
    const fallbackSrc = tile.getThumbnailSrc();

    // Should use original file path as fallback
    expect(fallbackSrc).toBe('/path/to/photo1.jpg');
  });

  it('should support lazy loading for performance', () => {
    const photos = Array(100).fill(null).map((_, i) => ({
      id: i + 1,
      file_path: `/path/to/photo${i + 1}.jpg`,
      file_name: `photo${i + 1}.jpg`,
    }));

    albumView.enableLazyLoading();
    albumView.displayPhotos(photos);

    // Should implement intersection observer for lazy loading
    expect(albumView.lazyLoadingEnabled).toBe(true);
  });
});