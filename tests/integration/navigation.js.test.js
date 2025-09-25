import { describe, it, expect, beforeEach, vi } from 'vitest';
import { App } from '../../src/App.js';

describe('Navigation Between Main Page and Albums', () => {
  let app;
  let mockDocument;

  beforeEach(() => {
    // Mock DOM elements
    mockDocument = {
      getElementById: vi.fn((id) => {
        const elements = {
          'app': { classList: { add: vi.fn(), remove: vi.fn() } },
          'album-list': { 
            classList: { add: vi.fn(), remove: vi.fn() },
            style: { display: '' }
          },
          'album-view': { 
            classList: { add: vi.fn(), remove: vi.fn() },
            style: { display: '' }
          },
          'album-title': { textContent: '' },
          'back-to-albums': { addEventListener: vi.fn() },
        };
        return elements[id] || { addEventListener: vi.fn(), classList: { add: vi.fn(), remove: vi.fn() } };
      }),
      querySelectorAll: vi.fn().mockReturnValue([]),
    };

    global.document = mockDocument;
    app = new App();
  });

  it('should show album list by default', () => {
    app.showAlbumList();

    const albumList = mockDocument.getElementById('album-list');
    const albumView = mockDocument.getElementById('album-view');

    expect(albumList.classList.remove).toHaveBeenCalledWith('hidden');
    expect(albumView.classList.add).toHaveBeenCalledWith('hidden');
  });

  it('should navigate to album view when album is clicked', () => {
    const mockAlbum = {
      id: 1,
      title: 'September 2025',
      photo_count: 15,
    };

    app.openAlbum(mockAlbum);

    const albumList = mockDocument.getElementById('album-list');
    const albumView = mockDocument.getElementById('album-view');
    const albumTitle = mockDocument.getElementById('album-title');

    expect(albumList.classList.add).toHaveBeenCalledWith('hidden');
    expect(albumView.classList.remove).toHaveBeenCalledWith('hidden');
    expect(albumTitle.textContent).toBe('September 2025');
  });

  it('should navigate back to album list when back button is clicked', () => {
    // First open an album
    app.openAlbum({ id: 1, title: 'Test Album' });
    
    // Then go back
    app.showAlbumList();

    const albumList = mockDocument.getElementById('album-list');
    const albumView = mockDocument.getElementById('album-view');

    expect(albumView.classList.add).toHaveBeenCalledWith('hidden');
    expect(albumList.classList.remove).toHaveBeenCalledWith('hidden');
  });

  it('should maintain album order when navigating back', async () => {
    const mockAlbums = [
      { id: 1, title: 'Album 1', display_order: 0 },
      { id: 2, title: 'Album 2', display_order: 1 },
    ];

    // Mock album service
    app.albumService = {
      getAlbums: vi.fn().mockResolvedValue(mockAlbums),
    };

    // Navigate to album and back
    app.openAlbum(mockAlbums[0]);
    await app.showAlbumList();

    expect(app.albumService.getAlbums).toHaveBeenCalled();
  });

  it('should update browser history during navigation', () => {
    // Mock history API
    global.history = {
      pushState: vi.fn(),
      replaceState: vi.fn(),
    };

    app.openAlbum({ id: 1, title: 'Test Album' });

    expect(history.pushState).toHaveBeenCalledWith(
      { view: 'album', albumId: 1 },
      'Test Album',
      '/album/1'
    );
  });

  it('should handle browser back button', () => {
    // Mock window and history
    global.window = {
      addEventListener: vi.fn(),
      history: { state: { view: 'albums' } },
    };

    app.initializeNavigation();

    // Simulate popstate event
    const popstateHandler = global.window.addEventListener.mock.calls
      .find(call => call[0] === 'popstate')?.[1];

    if (popstateHandler) {
      popstateHandler({ state: { view: 'albums' } });
    }

    const albumList = mockDocument.getElementById('album-list');
    expect(albumList.classList.remove).toHaveBeenCalledWith('hidden');
  });

  it('should preserve scroll position when navigating', () => {
    // Mock scroll behavior
    const mockScrollPosition = { x: 0, y: 100 };
    app.saveScrollPosition('albums', mockScrollPosition);

    app.showAlbumList();

    const restoredPosition = app.getScrollPosition('albums');
    expect(restoredPosition).toEqual(mockScrollPosition);
  });
});