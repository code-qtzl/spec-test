import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DragDropHandler } from '../../src/utils/DragDropHandler.js';

describe('Drag and Drop Album Reordering', () => {
  let dragDropHandler;
  let albumService;
  let mockElement;

  beforeEach(() => {
    // Mock DOM elements
    mockElement = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      classList: {
        add: vi.fn(),
        remove: vi.fn(),
      },
      dataset: { albumId: '1' },
      parentNode: {
        insertBefore: vi.fn(),
      },
    };

    // Mock album service
    albumService = {
      updateAlbumOrder: vi.fn(),
      getAlbums: vi.fn().mockResolvedValue([
        { id: 1, title: 'Album 1', display_order: 0 },
        { id: 2, title: 'Album 2', display_order: 1 },
        { id: 3, title: 'Album 3', display_order: 2 },
      ]),
    };

    dragDropHandler = new DragDropHandler(mockElement, {
      onReorder: albumService.updateAlbumOrder,
    });
  });

  it('should make album elements draggable', () => {
    const albums = [mockElement];

    dragDropHandler.initializeDragDrop(albums);

    expect(mockElement.addEventListener).toHaveBeenCalledWith(
      'dragstart',
      expect.any(Function)
    );
    expect(mockElement.addEventListener).toHaveBeenCalledWith(
      'dragover',
      expect.any(Function)
    );
    expect(mockElement.addEventListener).toHaveBeenCalledWith(
      'drop',
      expect.any(Function)
    );
  });

  it('should handle drag start event', () => {
    const dragEvent = {
      dataTransfer: {
        setData: vi.fn(),
        effectAllowed: '',
      },
      target: mockElement,
    };

    dragDropHandler.handleDragStart(dragEvent);

    expect(dragEvent.dataTransfer.setData).toHaveBeenCalledWith(
      'text/plain',
      '1'
    );
    expect(dragEvent.dataTransfer.effectAllowed).toBe('move');
    expect(mockElement.classList.add).toHaveBeenCalledWith('dragging');
  });

  it('should handle drop event and reorder albums', async () => {
    const dropEvent = {
      preventDefault: vi.fn(),
      dataTransfer: {
        getData: vi.fn().mockReturnValue('1'),
      },
      target: mockElement,
    };

    dragDropHandler.handleDrop(dropEvent);

    expect(dropEvent.preventDefault).toHaveBeenCalled();
    expect(albumService.updateAlbumOrder).toHaveBeenCalled();
  });

  it('should provide visual feedback during drag operations', () => {
    const dragOverEvent = {
      preventDefault: vi.fn(),
      target: mockElement,
    };

    dragDropHandler.handleDragOver(dragOverEvent);

    expect(dragOverEvent.preventDefault).toHaveBeenCalled();
    expect(mockElement.classList.add).toHaveBeenCalledWith('drag-over');
  });

  it('should persist album order changes', async () => {
    const albumIds = [3, 1, 2]; // New order

    await dragDropHandler.updateAlbumOrder(albumIds);

    expect(albumService.updateAlbumOrder).toHaveBeenCalledWith([
      { id: 3, display_order: 0 },
      { id: 1, display_order: 1 },
      { id: 2, display_order: 2 },
    ]);
  });
});
