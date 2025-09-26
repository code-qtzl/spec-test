/**
 * Main Application Class
 * Handles initialization, routing, and overall app state management
 */
export class App {
  constructor() {
    this.currentView = 'albums'; // 'albums' | 'photos'
    this.currentAlbumId = null;
    this.services = {
      database: null,
      photoMetadata: null,
      album: null,
    };
    this.components = {
      albumList: null,
      albumView: null,
    };
    this.dragDropHandler = null;
    this.isInitialized = false;
  }

  /**
   * Initialize the application
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.isInitialized) {
      return;
    }

    try {
      // Initialize services
      await this.initializeServices();

      // Initialize UI components
      this.initializeComponents();

      // Initialize drag and drop
      this.initializeDragDrop();

      // Set up event listeners
      this.setupEventListeners();

      // Load initial data
      await this.loadInitialData();

      // Render initial view
      this.render();

      this.isInitialized = true;
      console.log('Application initialized successfully');
    } catch (error) {
      console.error('Failed to initialize application:', error);
      throw error;
    }
  }

  /**
   * Initialize all services
   * @returns {Promise<void>}
   */
  async initializeServices() {
    const { BrowserDatabaseService } = await import(
      './services/BrowserDatabaseService.js'
    );
    const { PhotoMetadataService } = await import(
      './services/PhotoMetadataService.js'
    );
    const { AlbumService } = await import('./services/AlbumService.js');

    // Initialize browser database service
    this.services.database = new BrowserDatabaseService('photo_organizer');
    await this.services.database.initialize();

    // Initialize metadata service
    this.services.photoMetadata = new PhotoMetadataService();

    // Initialize album service
    this.services.album = new AlbumService(this.services.database);
  }

  /**
   * Initialize UI components
   */
  initializeComponents() {
    // These will be imported and initialized when needed
    this.components = {
      albumList: null,
      albumView: null,
    };
  }

  /**
   * Initialize drag and drop functionality
   */
  initializeDragDrop() {
    // Will be initialized when needed
    this.dragDropHandler = null;
  }

  /**
   * Set up global event listeners
   */
  setupEventListeners() {
    // File input for photo import
    const fileInput = document.getElementById('file-input');
    if (fileInput) {
      fileInput.addEventListener('change', (event) => {
        this.handleFileImport(event.target.files);
      });
    }

    // Navigation buttons
    const albumsButton = document.getElementById('albums-button');
    if (albumsButton) {
      albumsButton.addEventListener('click', () => {
        this.navigateToAlbums();
      });
    }

    // Import button
    const importButton = document.getElementById('import-button');
    if (importButton) {
      importButton.addEventListener('click', () => {
        this.triggerFileImport();
      });
    }

    // Global error handler
    window.addEventListener('error', (event) => {
      console.error('Global error:', event.error);
      this.showError('An unexpected error occurred');
    });
  }

  /**
   * Load initial application data
   * @returns {Promise<void>}
   */
  async loadInitialData() {
    try {
      // Load user preferences
      const preferences = await this.services.database.getUserPreferences();

      // Apply preferences
      if (preferences.view) {
        this.currentView = preferences.view;
      }

      if (preferences.currentAlbumId) {
        this.currentAlbumId = parseInt(preferences.currentAlbumId, 10);
      }
    } catch (error) {
      console.warn('Failed to load user preferences:', error);
      // Continue with defaults
    }
  }

  /**
   * Render the current view
   */
  async render() {
    const appContainer = document.getElementById('app');
    if (!appContainer) {
      throw new Error('App container not found');
    }

    try {
      if (this.currentView === 'albums') {
        await this.renderAlbumsView();
      } else if (this.currentView === 'photos' && this.currentAlbumId) {
        await this.renderAlbumView(this.currentAlbumId);
      } else {
        // Default to albums view
        this.currentView = 'albums';
        await this.renderAlbumsView();
      }
    } catch (error) {
      console.error('Failed to render view:', error);
      this.showError('Failed to load content');
    }
  }

  /**
   * Render the albums list view
   * @returns {Promise<void>}
   */
  async renderAlbumsView() {
    if (!this.components.albumList) {
      const { AlbumList } = await import('./components/AlbumList.js');
      this.components.albumList = new AlbumList(this.services.album, this);
    }

    await this.components.albumList.render();
    this.updateNavigationState('albums');
  }

  /**
   * Render the album photos view
   * @param {number} albumId Album ID to display
   * @returns {Promise<void>}
   */
  async renderAlbumView(albumId) {
    if (!this.components.albumView) {
      const { AlbumView } = await import('./components/AlbumView.js');
      this.components.albumView = new AlbumView(this.services.album, this);
    }

    await this.components.albumView.render(albumId);
    this.updateNavigationState('photos');
  }

  /**
   * Navigate to albums list
   */
  async navigateToAlbums() {
    this.currentView = 'albums';
    this.currentAlbumId = null;
    await this.render();
    await this.saveUserPreferences();
  }

  /**
   * Navigate to specific album
   * @param {number} albumId Album ID
   */
  async navigateToAlbum(albumId) {
    this.currentView = 'photos';
    this.currentAlbumId = albumId;
    await this.render();
    await this.saveUserPreferences();
  }

  /**
   * Trigger file import dialog
   */
  triggerFileImport() {
    const fileInput = document.getElementById('file-input');
    if (fileInput) {
      fileInput.click();
    }
  }

  /**
   * Handle file import
   * @param {FileList} files Selected files
   * @returns {Promise<void>}
   */
  async handleFileImport(files) {
    if (!files || files.length === 0) {
      return;
    }

    try {
      this.showProgress('Importing photos...');

      // Process files with progress callback
      const results = await this.services.photoMetadata.processFiles(files, {
        onProgress: (current, total) => {
          this.updateProgress(`Processing ${current}/${total} photos...`);
        },
      });

      // Save processed photos to database
      const savedPhotos = [];
      for (const result of results) {
        if (!result.error && !result.skipped) {
          const photo = await this.services.database.createPhoto(result);
          savedPhotos.push(photo);
        }
      }

      // Create date-based albums
      if (savedPhotos.length > 0) {
        await this.services.album.groupPhotosByDate(savedPhotos);
      }

      this.hideProgress();
      this.showSuccess(`Imported ${savedPhotos.length} photos successfully`);

      // Refresh current view
      await this.render();
    } catch (error) {
      this.hideProgress();
      console.error('Import failed:', error);
      this.showError('Failed to import photos: ' + error.message);
    }
  }

  /**
   * Update navigation UI state
   * @param {string} activeView Current active view
   */
  updateNavigationState(activeView) {
    const albumsButton = document.getElementById('albums-button');
    const photosButton = document.getElementById('photos-button');

    if (albumsButton) {
      albumsButton.classList.toggle('active', activeView === 'albums');
    }

    if (photosButton) {
      photosButton.classList.toggle('active', activeView === 'photos');
    }
  }

  /**
   * Save user preferences
   * @returns {Promise<void>}
   */
  async saveUserPreferences() {
    try {
      await this.services.database.setUserPreference('view', this.currentView);
      if (this.currentAlbumId) {
        await this.services.database.setUserPreference(
          'currentAlbumId',
          this.currentAlbumId.toString()
        );
      }
    } catch (error) {
      console.warn('Failed to save user preferences:', error);
    }
  }

  /**
   * Show progress indicator
   * @param {string} message Progress message
   */
  showProgress(message) {
    const progressContainer = document.getElementById('progress-container');
    const progressMessage = document.getElementById('progress-message');

    if (progressContainer && progressMessage) {
      progressMessage.textContent = message;
      progressContainer.style.display = 'block';
    }
  }

  /**
   * Update progress message
   * @param {string} message Updated message
   */
  updateProgress(message) {
    const progressMessage = document.getElementById('progress-message');
    if (progressMessage) {
      progressMessage.textContent = message;
    }
  }

  /**
   * Hide progress indicator
   */
  hideProgress() {
    const progressContainer = document.getElementById('progress-container');
    if (progressContainer) {
      progressContainer.style.display = 'none';
    }
  }

  /**
   * Show success message
   * @param {string} message Success message
   */
  showSuccess(message) {
    this.showNotification(message, 'success');
  }

  /**
   * Show error message
   * @param {string} message Error message
   */
  showError(message) {
    this.showNotification(message, 'error');
  }

  /**
   * Show notification
   * @param {string} message Notification message
   * @param {string} type Notification type ('success' | 'error' | 'info')
   */
  showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;

    const container =
      document.getElementById('notifications-container') || document.body;
    container.appendChild(notification);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 5000);
  }

  /**
   * Get current application state
   * @returns {Object} Current state
   */
  getState() {
    return {
      currentView: this.currentView,
      currentAlbumId: this.currentAlbumId,
      isInitialized: this.isInitialized,
    };
  }
}
