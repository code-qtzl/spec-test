import { PhotoTile } from './PhotoTile.js';
import { DragDropHandler } from '../utils/DragDropHandler.js';

/**
 * AlbumView Component
 * Displays photos in an album with drag-and-drop reordering
 */
export class AlbumView {
  constructor(albumService, app) {
    this.albumService = albumService;
    this.app = app;
    this.album = null;
    this.photos = [];
    this.photoTiles = [];
    this.element = null;
    this.dragDropHandler = null;
    this.selectedPhotos = new Set();
  }

  /**
   * Render the album view
   * @param {number} albumId Album ID to display
   * @returns {Promise<void>}
   */
  async render(albumId) {
    await this.loadAlbum(albumId);
    this.createElements();
    this.attachEventListeners();
    this.renderPhotos();
    this.initializeDragDrop();
  }

  /**
   * Load album and photos
   * @param {number} albumId Album ID
   * @returns {Promise<void>}
   */
  async loadAlbum(albumId) {
    try {
      const albumData = await this.albumService.getAlbumWithPhotos(albumId);
      this.album = albumData;
      this.photos = albumData.photos || [];
    } catch (error) {
      console.error('Failed to load album:', error);
      throw error;
    }
  }

  /**
   * Create DOM elements
   */
  createElements() {
    const appContainer = document.getElementById('app');
    const albumTitle = this.album.name || this.album.title || 'Untitled Album';
    const photoCount = this.photos.length;
    const photoText = photoCount === 1 ? 'photo' : 'photos';

    appContainer.innerHTML = `
      <div class="album-view-container">
        <div class="album-view-header">
          <div class="album-nav">
            <button id="back-to-albums" class="nav-button">
              <span class="nav-icon">←</span>
              Back to Albums
            </button>
          </div>
          
          <div class="album-title-section">
            <h1 class="album-title">${albumTitle}</h1>
            <div class="album-stats">
              <span class="photo-count">${photoCount} ${photoText}</span>
              ${this.album.description ? `<span class="album-description">${this.album.description}</span>` : ''}
            </div>
          </div>

          <div class="album-actions">
            <button id="add-photos-button" class="action-button">
              <span class="action-icon">+</span>
              Add Photos
            </button>
            <button id="selection-mode-button" class="action-button" data-active="false">
              <span class="action-icon">☑</span>
              Select
            </button>
          </div>
        </div>

        <div class="selection-toolbar" id="selection-toolbar" style="display: none;">
          <div class="selection-info">
            <span id="selection-count">0</span> selected
          </div>
          <div class="selection-actions">
            <button id="delete-selected" class="toolbar-button danger">
              Delete Selected
            </button>
            <button id="move-selected" class="toolbar-button">
              Move to Album
            </button>
            <button id="clear-selection" class="toolbar-button">
              Clear Selection
            </button>
          </div>
        </div>

        <div class="photo-grid" id="photo-grid">
          <!-- Photos will be inserted here -->
        </div>

        <div class="empty-album" id="empty-album" style="display: none;">
          <div class="empty-album-icon">📷</div>
          <h2>No Photos in Album</h2>
          <p>Add some photos to get started</p>
          <button id="add-photos-empty" class="add-photos-button">
            Add Photos
          </button>
        </div>
      </div>
    `;

    this.element = appContainer.querySelector('.album-view-container');
  }

  /**
   * Attach event listeners
   */
  attachEventListeners() {
    // Back button
    document.getElementById('back-to-albums').addEventListener('click', () => {
      this.app.navigateToAlbums();
    });

    // Add photos button
    document
      .getElementById('add-photos-button')
      .addEventListener('click', () => {
        this.app.triggerFileImport();
      });

    // Add photos button in empty state
    const addPhotosEmpty = document.getElementById('add-photos-empty');
    if (addPhotosEmpty) {
      addPhotosEmpty.addEventListener('click', () => {
        this.app.triggerFileImport();
      });
    }

    // Selection mode toggle
    document
      .getElementById('selection-mode-button')
      .addEventListener('click', () => {
        this.toggleSelectionMode();
      });

    // Selection toolbar actions
    document.getElementById('delete-selected').addEventListener('click', () => {
      this.deleteSelectedPhotos();
    });

    document.getElementById('move-selected').addEventListener('click', () => {
      this.moveSelectedPhotos();
    });

    document.getElementById('clear-selection').addEventListener('click', () => {
      this.clearSelection();
    });

    // Photo clicks
    document.getElementById('photo-grid').addEventListener('click', (event) => {
      const photoTile = event.target.closest('.photo-tile');
      if (photoTile) {
        this.handlePhotoClick(photoTile, event);
      }
    });
  }

  /**
   * Render photos in the grid
   */
  renderPhotos() {
    const photoGrid = document.getElementById('photo-grid');
    const emptyAlbum = document.getElementById('empty-album');

    if (this.photos.length === 0) {
      photoGrid.style.display = 'none';
      emptyAlbum.style.display = 'block';
      return;
    }

    photoGrid.style.display = 'grid';
    emptyAlbum.style.display = 'none';

    // Clear existing tiles
    this.photoTiles = [];
    photoGrid.innerHTML = '';

    // Create photo tiles
    this.photos.forEach((photo) => {
      const tile = new PhotoTile(photo, {
        size: 'medium',
        draggable: true,
        selectable: this.isSelectionMode(),
        clickHandler: (clickedPhoto, event) => {
          this.handlePhotoTileClick(clickedPhoto, event);
        },
      });

      const tileElement = tile.render();
      photoGrid.appendChild(tileElement);
      this.photoTiles.push(tile);
    });
  }

  /**
   * Initialize drag and drop functionality
   */
  initializeDragDrop() {
    const photoGrid = document.getElementById('photo-grid');

    if (this.dragDropHandler) {
      this.dragDropHandler.destroy();
    }

    this.dragDropHandler = new DragDropHandler(photoGrid, {
      draggableSelector: '.photo-tile-draggable',
      onReorder: (reorderData) => {
        this.handlePhotoReorder(reorderData);
      },
    });
  }

  /**
   * Handle photo tile click
   * @param {Object} photo Photo data
   * @param {Event} _event Click event
   */
  handlePhotoTileClick(photo, _event) {
    if (this.isSelectionMode()) {
      this.togglePhotoSelection(photo.id);
    } else {
      // Open photo in full view (future feature)
      console.log('Open photo:', photo);
    }
  }

  /**
   * Handle photo click on DOM element
   * @param {HTMLElement} photoTile Photo tile element
   * @param {Event} _event Click event
   */
  handlePhotoClick(photoTile, _event) {
    const photoId = parseInt(photoTile.dataset.photoId, 10);

    if (this.isSelectionMode()) {
      this.togglePhotoSelection(photoId);
    }
  }

  /**
   * Handle photo reorder from drag and drop
   * @param {Object} reorderData Reorder data from drag drop handler
   */
  async handlePhotoReorder(reorderData) {
    try {
      // Update local photos array
      const photo = this.photos.splice(reorderData.fromIndex, 1)[0];
      this.photos.splice(reorderData.toIndex, 0, photo);

      // Update database
      const photoIds = this.photos.map((p) => p.id);
      await this.albumService.reorderPhotos(this.album.id, photoIds);

      console.log('Photos reordered successfully');
    } catch (error) {
      console.error('Failed to reorder photos:', error);
      this.app.showError('Failed to reorder photos');

      // Refresh to restore correct order
      await this.refresh();
    }
  }

  /**
   * Toggle selection mode
   */
  toggleSelectionMode() {
    const button = document.getElementById('selection-mode-button');
    const isActive = button.dataset.active === 'true';

    button.dataset.active = (!isActive).toString();
    button.querySelector('.action-icon').textContent = isActive ? '☑' : '☐';

    // Update photo tiles
    this.photoTiles.forEach((tile) => {
      tile.options.selectable = !isActive;
      tile.element.classList.toggle('photo-tile-selectable', !isActive);
    });

    // Show/hide selection toolbar
    this.updateSelectionToolbar();

    if (isActive) {
      this.clearSelection();
    }
  }

  /**
   * Check if selection mode is active
   * @returns {boolean} True if selection mode is active
   */
  isSelectionMode() {
    const button = document.getElementById('selection-mode-button');
    return button.dataset.active === 'true';
  }

  /**
   * Toggle photo selection
   * @param {number} photoId Photo ID
   */
  togglePhotoSelection(photoId) {
    if (this.selectedPhotos.has(photoId)) {
      this.selectedPhotos.delete(photoId);
    } else {
      this.selectedPhotos.add(photoId);
    }

    // Update tile appearance
    const tile = this.photoTiles.find((t) => t.photo.id === photoId);
    if (tile) {
      tile.setSelected(this.selectedPhotos.has(photoId));
    }

    this.updateSelectionToolbar();
  }

  /**
   * Clear all selections
   */
  clearSelection() {
    this.selectedPhotos.clear();
    this.photoTiles.forEach((tile) => {
      tile.setSelected(false);
    });
    this.updateSelectionToolbar();
  }

  /**
   * Update selection toolbar
   */
  updateSelectionToolbar() {
    const toolbar = document.getElementById('selection-toolbar');
    const countElement = document.getElementById('selection-count');

    const selectionCount = this.selectedPhotos.size;
    const showToolbar = this.isSelectionMode() && selectionCount > 0;

    toolbar.style.display = showToolbar ? 'flex' : 'none';
    countElement.textContent = selectionCount;
  }

  /**
   * Delete selected photos
   */
  async deleteSelectedPhotos() {
    if (this.selectedPhotos.size === 0) return;

    const confirmed = confirm(
      `Delete ${this.selectedPhotos.size} selected photos?`
    );
    if (!confirmed) return;

    try {
      // Delete photos from album and database
      for (const photoId of this.selectedPhotos) {
        await this.albumService.removePhotoFromAlbum(photoId, this.album.id);
      }

      this.clearSelection();
      await this.refresh();

      this.app.showSuccess(`Deleted ${this.selectedPhotos.size} photos`);
    } catch (error) {
      console.error('Failed to delete photos:', error);
      this.app.showError('Failed to delete photos');
    }
  }

  /**
   * Move selected photos to another album
   */
  async moveSelectedPhotos() {
    // This would open a dialog to select target album
    // For now, just show a placeholder
    this.app.showError('Move photos feature not implemented yet');
  }

  /**
   * Refresh the album view
   * @returns {Promise<void>}
   */
  async refresh() {
    try {
      await this.loadAlbum(this.album.id);
      this.renderPhotos();
      this.initializeDragDrop();
    } catch (error) {
      console.error('Failed to refresh album:', error);
      this.app.showError('Failed to refresh album');
    }
  }

  /**
   * Get current album data
   * @returns {Object} Album data
   */
  getAlbum() {
    return this.album;
  }

  /**
   * Get current photos
   * @returns {Array} Photos array
   */
  getPhotos() {
    return this.photos;
  }

  /**
   * Get selected photo IDs
   * @returns {Set} Set of selected photo IDs
   */
  getSelectedPhotos() {
    return new Set(this.selectedPhotos);
  }
}
