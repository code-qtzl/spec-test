/**
 * AlbumList Component
 * Displays list of photo albums with navigation
 */
export class AlbumList {
  constructor(albumService, app) {
    this.albumService = albumService;
    this.app = app;
    this.albums = [];
    this.element = null;
    this.sortBy = 'date_created';
    this.sortOrder = 'DESC';
  }

  /**
   * Render the album list
   * @returns {Promise<void>}
   */
  async render() {
    await this.loadAlbums();
    this.createElements();
    this.attachEventListeners();
    this.updateDisplay();
  }

  /**
   * Load albums from service
   * @returns {Promise<void>}
   */
  async loadAlbums() {
    try {
      this.albums = await this.albumService.getAllAlbums({
        sortBy: this.sortBy,
        sortOrder: this.sortOrder,
      });
    } catch (error) {
      console.error('Failed to load albums:', error);
      this.albums = [];
    }
  }

  /**
   * Create DOM elements
   */
  createElements() {
    const appContainer = document.getElementById('app');
    appContainer.innerHTML = `
      <div class="album-list-container">
        <div class="album-list-header">
          <h1>Photo Albums</h1>
          <div class="album-list-controls">
            <div class="sort-controls">
              <select id="sort-select" class="sort-select">
                <option value="date_created,DESC">Newest First</option>
                <option value="date_created,ASC">Oldest First</option>
                <option value="name,ASC">Name A-Z</option>
                <option value="name,DESC">Name Z-A</option>
                <option value="photo_count,DESC">Most Photos</option>
                <option value="photo_count,ASC">Least Photos</option>
              </select>
            </div>
            <button id="refresh-albums" class="refresh-button">
              <span class="refresh-icon">↻</span>
              Refresh
            </button>
          </div>
        </div>
        
        <div class="album-list-stats">
          <div class="stats-item">
            <span class="stats-number" id="total-albums">0</span>
            <span class="stats-label">Albums</span>
          </div>
          <div class="stats-item">
            <span class="stats-number" id="total-photos">0</span>
            <span class="stats-label">Photos</span>
          </div>
        </div>

        <div class="album-grid" id="album-grid">
          <!-- Albums will be inserted here -->
        </div>

        <div class="empty-state" id="empty-state" style="display: none;">
          <div class="empty-state-icon">📁</div>
          <h2>No Albums Yet</h2>
          <p>Import some photos to create your first album</p>
          <button id="import-photos-button" class="import-button">
            Import Photos
          </button>
        </div>
      </div>
    `;

    this.element = appContainer.querySelector('.album-list-container');
  }

  /**
   * Attach event listeners
   */
  attachEventListeners() {
    // Sort control
    const sortSelect = document.getElementById('sort-select');
    sortSelect.addEventListener('change', (event) => {
      const [sortBy, sortOrder] = event.target.value.split(',');
      this.setSortOptions(sortBy, sortOrder);
    });

    // Refresh button
    const refreshButton = document.getElementById('refresh-albums');
    refreshButton.addEventListener('click', () => {
      this.refresh();
    });

    // Import button in empty state
    const importButton = document.getElementById('import-photos-button');
    if (importButton) {
      importButton.addEventListener('click', () => {
        this.app.triggerFileImport();
      });
    }

    // Album clicks
    const albumGrid = document.getElementById('album-grid');
    albumGrid.addEventListener('click', (event) => {
      const albumCard = event.target.closest('.album-card');
      if (albumCard) {
        const albumId = parseInt(albumCard.dataset.albumId, 10);
        this.app.navigateToAlbum(albumId);
      }
    });
  }

  /**
   * Update display with current albums
   */
  updateDisplay() {
    this.updateStats();
    this.renderAlbums();
  }

  /**
   * Update statistics display
   */
  async updateStats() {
    try {
      const stats = await this.albumService.getAlbumStats();

      document.getElementById('total-albums').textContent = stats.totalAlbums;
      document.getElementById('total-photos').textContent = stats.totalPhotos;
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  }

  /**
   * Render album cards
   */
  renderAlbums() {
    const albumGrid = document.getElementById('album-grid');
    const emptyState = document.getElementById('empty-state');

    if (this.albums.length === 0) {
      albumGrid.style.display = 'none';
      emptyState.style.display = 'block';
      return;
    }

    albumGrid.style.display = 'grid';
    emptyState.style.display = 'none';

    albumGrid.innerHTML = this.albums
      .map((album) => this.renderAlbumCard(album))
      .join('');
  }

  /**
   * Render individual album card
   * @param {Object} album Album data
   * @returns {string} Album card HTML
   */
  renderAlbumCard(album) {
    const coverImage = this.getCoverImageSrc(album);
    const displayName = album.name || album.title || 'Untitled Album';
    const photoCount = album.photo_count || 0;
    const photoText = photoCount === 1 ? 'photo' : 'photos';
    const dateText = this.formatAlbumDate(album);

    return `
      <div class="album-card" data-album-id="${album.id}">
        <div class="album-cover">
          <img 
            src="${coverImage}" 
            alt="${displayName}"
            class="album-cover-image"
            loading="lazy"
          />
          <div class="album-overlay">
            <div class="album-info">
              <h3 class="album-title">${displayName}</h3>
              <div class="album-meta">
                <span class="album-photo-count">${photoCount} ${photoText}</span>
                ${dateText ? `<span class="album-date">${dateText}</span>` : ''}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Get cover image source for album
   * @param {Object} album Album data
   * @returns {string} Image source URL
   */
  getCoverImageSrc(album) {
    if (album.cover_photo_thumbnail) {
      return album.cover_photo_thumbnail;
    }

    // Generate placeholder based on album name
    return this.generateAlbumPlaceholder(album.name || album.title || 'Album');
  }

  /**
   * Generate placeholder image for album
   * @param {string} albumName Album name
   * @returns {string} Data URL for placeholder
   */
  generateAlbumPlaceholder(albumName) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 300;
    canvas.height = 200;

    // Generate color based on album name
    const colors = [
      '#FF6B6B',
      '#4ECDC4',
      '#45B7D1',
      '#96CEB4',
      '#FFEAA7',
      '#DDA0DD',
      '#98D8C8',
      '#F7DC6F',
      '#BB8FCE',
      '#85C1E9',
    ];
    const colorIndex = albumName.length % colors.length;
    const backgroundColor = colors[colorIndex];

    // Draw background
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, 300, 200);

    // Draw overlay pattern
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    for (let i = 0; i < 10; i++) {
      const x = Math.random() * 300;
      const y = Math.random() * 200;
      const size = Math.random() * 20 + 10;
      ctx.fillRect(x, y, size, size);
    }

    // Draw album icon
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📁', 150, 100);

    return canvas.toDataURL();
  }

  /**
   * Format album date for display
   * @param {Object} album Album data
   * @returns {string} Formatted date
   */
  formatAlbumDate(album) {
    if (album.date_period) {
      // This is a date-based album
      return album.date_period;
    }

    if (album.date_created) {
      const date = new Date(album.date_created);
      return date.toLocaleDateString();
    }

    return '';
  }

  /**
   * Set sort options and refresh
   * @param {string} sortBy Sort field
   * @param {string} sortOrder Sort order
   */
  async setSortOptions(sortBy, sortOrder) {
    this.sortBy = sortBy;
    this.sortOrder = sortOrder;
    await this.refresh();
  }

  /**
   * Refresh the album list
   * @returns {Promise<void>}
   */
  async refresh() {
    try {
      this.showLoading();
      await this.loadAlbums();
      this.updateDisplay();
    } catch (error) {
      console.error('Failed to refresh albums:', error);
      this.app.showError('Failed to refresh albums');
    } finally {
      this.hideLoading();
    }
  }

  /**
   * Show loading state
   */
  showLoading() {
    const albumGrid = document.getElementById('album-grid');
    albumGrid.innerHTML = `
      <div class="loading-state">
        <div class="loading-spinner"></div>
        <p>Loading albums...</p>
      </div>
    `;
  }

  /**
   * Hide loading state
   */
  hideLoading() {
    // Loading will be replaced by actual content in updateDisplay()
  }

  /**
   * Filter albums by search term
   * @param {string} searchTerm Search term
   */
  filterAlbums(searchTerm) {
    const albumCards = document.querySelectorAll('.album-card');
    const lowercaseSearch = searchTerm.toLowerCase();

    albumCards.forEach((card) => {
      const title = card
        .querySelector('.album-title')
        .textContent.toLowerCase();
      const matches = title.includes(lowercaseSearch);
      card.style.display = matches ? 'block' : 'none';
    });
  }

  /**
   * Get currently displayed albums
   * @returns {Array} Array of album objects
   */
  getAlbums() {
    return this.albums;
  }
}
