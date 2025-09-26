/**
 * Browser-compatible Database Service using IndexedDB
 * Provides the same API as DatabaseService but works in browsers
 */
export class BrowserDatabaseService {
  constructor(dbName = 'photo_organizer') {
    this.dbName = dbName;
    this.db = null;
    this.version = 1;
  }

  /**
   * Connect to IndexedDB
   * @returns {Promise<void>}
   */
  async connect() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Create photos object store
        if (!db.objectStoreNames.contains('photos')) {
          const photosStore = db.createObjectStore('photos', {
            keyPath: 'id',
            autoIncrement: true,
          });
          photosStore.createIndex('file_path', 'file_path', { unique: true });
          photosStore.createIndex('date_taken', 'date_taken');
        }

        // Create albums object store
        if (!db.objectStoreNames.contains('albums')) {
          const albumsStore = db.createObjectStore('albums', {
            keyPath: 'id',
            autoIncrement: true,
          });
          albumsStore.createIndex('title', 'title');
          albumsStore.createIndex('date_group', 'date_group');
          albumsStore.createIndex('display_order', 'display_order');
        }

        // Create album_photos object store
        if (!db.objectStoreNames.contains('album_photos')) {
          const albumPhotosStore = db.createObjectStore('album_photos', {
            keyPath: ['album_id', 'photo_id'],
          });
          albumPhotosStore.createIndex('album_id', 'album_id');
          albumPhotosStore.createIndex('photo_id', 'photo_id');
        }

        // Create user_preferences object store
        if (!db.objectStoreNames.contains('user_preferences')) {
          db.createObjectStore('user_preferences', { keyPath: 'key' });
        }
      };
    });
  }

  /**
   * Initialize database connection and create tables
   * @returns {Promise<void>}
   */
  async initialize() {
    if (!this.db) {
      await this.connect();
    }
    console.log('Browser database initialized successfully');
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }

  /**
   * Insert a new photo record
   * @param {Object} photoData Photo data object
   * @returns {Promise<Object>} Inserted photo with ID
   */
  async insertPhoto(photoData) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photos'], 'readwrite');
      const store = transaction.objectStore('photos');

      const photoWithTimestamp = {
        ...photoData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const request = store.add(photoWithTimestamp);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        resolve({ ...photoWithTimestamp, id: request.result });
      };
    });
  }

  /**
   * Check if a photo exists by file path
   * @param {string} filePath File path to check
   * @returns {Promise<boolean>} True if photo exists
   */
  async photoExists(filePath) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photos'], 'readonly');
      const store = transaction.objectStore('photos');
      const index = store.index('file_path');
      const request = index.get(filePath);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(!!request.result);
    });
  }

  /**
   * Get photo by ID
   * @param {number} photoId Photo ID
   * @returns {Promise<Object|null>} Photo object or null
   */
  async getPhotoById(photoId) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photos'], 'readonly');
      const store = transaction.objectStore('photos');
      const request = store.get(photoId);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result || null);
    });
  }

  /**
   * Get photos by album ID
   * @param {number} albumId Album ID
   * @returns {Promise<Array>} Array of photos
   */
  async getPhotosByAlbumId(albumId) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(
        ['album_photos', 'photos'],
        'readonly'
      );
      const albumPhotosStore = transaction.objectStore('album_photos');
      const photosStore = transaction.objectStore('photos');
      const index = albumPhotosStore.index('album_id');
      const request = index.getAll(albumId);

      request.onerror = () => reject(request.error);
      request.onsuccess = async () => {
        const albumPhotos = request.result;
        const photos = [];

        for (const albumPhoto of albumPhotos) {
          const photoRequest = photosStore.get(albumPhoto.photo_id);
          await new Promise((resolve) => {
            photoRequest.onsuccess = () => {
              if (photoRequest.result) {
                photos.push(photoRequest.result);
              }
              resolve();
            };
          });
        }

        resolve(photos);
      };
    });
  }

  /**
   * Insert a new album record
   * @param {Object} albumData Album data object
   * @returns {Promise<Object>} Inserted album with ID
   */
  async insertAlbum(albumData) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['albums'], 'readwrite');
      const store = transaction.objectStore('albums');

      const albumWithTimestamp = {
        ...albumData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const request = store.add(albumWithTimestamp);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        resolve({ ...albumWithTimestamp, id: request.result });
      };
    });
  }

  /**
   * Update album record
   * @param {number} albumId Album ID
   * @param {Object} updates Update data
   * @returns {Promise<boolean>} True if update successful
   */
  async updateAlbum(albumId, updates) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['albums'], 'readwrite');
      const store = transaction.objectStore('albums');

      const getRequest = store.get(albumId);

      getRequest.onerror = () => reject(getRequest.error);
      getRequest.onsuccess = () => {
        if (!getRequest.result) {
          reject(new Error(`Album with ID ${albumId} not found`));
          return;
        }

        const updatedAlbum = {
          ...getRequest.result,
          ...updates,
          updated_at: new Date().toISOString(),
        };

        const putRequest = store.put(updatedAlbum);
        putRequest.onerror = () => reject(putRequest.error);
        putRequest.onsuccess = () => resolve(true);
      };
    });
  }

  /**
   * Delete album record
   * @param {number} albumId Album ID
   * @returns {Promise<boolean>} True if deletion successful
   */
  async deleteAlbum(albumId) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['albums'], 'readwrite');
      const store = transaction.objectStore('albums');
      const request = store.delete(albumId);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(true);
    });
  }

  /**
   * Get all albums
   * @returns {Promise<Array>} Array of albums
   */
  async getAlbums() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['albums'], 'readonly');
      const store = transaction.objectStore('albums');
      const request = store.getAll();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result || []);
    });
  }

  /**
   * Get album by ID
   * @param {number} albumId Album ID
   * @returns {Promise<Object|null>} Album object or null
   */
  async getAlbumById(albumId) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['albums'], 'readonly');
      const store = transaction.objectStore('albums');
      const request = store.get(albumId);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result || null);
    });
  }

  /**
   * Update album display order
   * @param {Array} orderUpdates Array of {id, display_order} objects
   * @returns {Promise<boolean>} True if all updates successful
   */
  async updateAlbumDisplayOrder(orderUpdates) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['albums'], 'readwrite');
      const store = transaction.objectStore('albums');
      let completed = 0;
      const total = orderUpdates.length;

      if (total === 0) {
        resolve(true);
        return;
      }

      orderUpdates.forEach((update) => {
        const getRequest = store.get(update.id);

        getRequest.onsuccess = () => {
          if (getRequest.result) {
            const updatedAlbum = {
              ...getRequest.result,
              display_order: update.display_order,
              updated_at: new Date().toISOString(),
            };

            const putRequest = store.put(updatedAlbum);
            putRequest.onsuccess = () => {
              completed++;
              if (completed === total) {
                resolve(true);
              }
            };
            putRequest.onerror = () => reject(putRequest.error);
          } else {
            completed++;
            if (completed === total) {
              resolve(true);
            }
          }
        };

        getRequest.onerror = () => reject(getRequest.error);
      });
    });
  }

  /**
   * Add photo to album
   * @param {number} albumId Album ID
   * @param {number} photoId Photo ID
   * @returns {Promise<boolean>} True if relationship created
   */
  async addPhotoToAlbum(albumId, photoId) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['album_photos'], 'readwrite');
      const store = transaction.objectStore('album_photos');

      const relationship = {
        album_id: albumId,
        photo_id: photoId,
        created_at: new Date().toISOString(),
      };

      const request = store.put(relationship);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(true);
    });
  }

  /**
   * Remove photo from album
   * @param {number} albumId Album ID
   * @param {number} photoId Photo ID
   * @returns {Promise<boolean>} True if relationship removed
   */
  async removePhotoFromAlbum(albumId, photoId) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['album_photos'], 'readwrite');
      const store = transaction.objectStore('album_photos');
      const request = store.delete([albumId, photoId]);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(true);
    });
  }

  /**
   * Get user preference
   * @param {string} key Preference key
   * @returns {Promise<any>} Preference value
   */
  async getUserPreference(key) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['user_preferences'], 'readonly');
      const store = transaction.objectStore('user_preferences');
      const request = store.get(key);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        resolve(request.result ? request.result.value : null);
      };
    });
  }

  /**
   * Set user preference
   * @param {string} key Preference key
   * @param {any} value Preference value
   * @returns {Promise<boolean>} True if successful
   */
  async setUserPreference(key, value) {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(
        ['user_preferences'],
        'readwrite'
      );
      const store = transaction.objectStore('user_preferences');

      const preference = {
        key: key,
        value: value,
        updated_at: new Date().toISOString(),
      };

      const request = store.put(preference);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(true);
    });
  }

  /**
   * Transaction methods for compatibility
   */
  beginTransaction() {
    // IndexedDB handles transactions differently, so we'll use a no-op for compatibility
    console.log('Browser DB: Transaction begun (handled automatically)');
  }

  commitTransaction() {
    // IndexedDB auto-commits transactions
    console.log('Browser DB: Transaction committed (handled automatically)');
  }

  rollbackTransaction() {
    // IndexedDB handles rollbacks automatically on errors
    console.log('Browser DB: Transaction rolled back (handled automatically)');
  }

  /**
   * Create a photo (alias for insertPhoto for compatibility)
   * @param {Object} photoData Photo data object
   * @returns {Promise<Object>} Created photo with ID
   */
  async createPhoto(photoData) {
    return await this.insertPhoto(photoData);
  }

  /**
   * Get total album count
   * @returns {Promise<number>} Total number of albums
   */
  async getAlbumCount() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['albums'], 'readonly');
      const store = transaction.objectStore('albums');
      const request = store.count();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  /**
   * Get total photo count
   * @returns {Promise<number>} Total number of photos
   */
  async getPhotoCount() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photos'], 'readonly');
      const store = transaction.objectStore('photos');
      const request = store.count();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  /**
   * Get count of date-based albums
   * @returns {Promise<number>} Number of date-based albums
   */
  async getDateAlbumCount() {
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['albums'], 'readonly');
      const store = transaction.objectStore('albums');
      const request = store.getAll();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const albums = request.result || [];
        // Count albums that have a date_group property (indicating they're date-based)
        const dateAlbums = albums.filter(
          (album) => album.date_group && album.date_group !== 'custom'
        );
        resolve(dateAlbums.length);
      };
    });
  }
}
