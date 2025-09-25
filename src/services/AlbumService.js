/**
 * Service for album operations and photo organization
 */
export class AlbumService {
  constructor(databaseService) {
    this.db = databaseService;
  }

  /**
   * Group photos by date with configurable granularity
   * @param {Array} photos Array of photo objects
   * @param {string} granularity Date grouping granularity ('day', 'week', 'month', 'year')
   * @returns {Promise<Array>} Array of album objects with grouped photos
   */
  async groupPhotosByDate(photos, granularity = 'month') {
    if (!photos || photos.length === 0) {
      return [];
    }

    // Group photos by date
    const groups = this.groupPhotosByDatePeriod(photos, granularity);

    // Create or update albums for each group
    const albums = [];
    for (const [dateKey, groupPhotos] of Object.entries(groups)) {
      const album = await this.createOrUpdateDateAlbum(
        dateKey,
        groupPhotos,
        granularity
      );
      albums.push(album);
    }

    // Sort albums by date (newest first)
    albums.sort((a, b) => new Date(b.date_period) - new Date(a.date_period));

    return albums;
  }

  /**
   * Group photos by date period
   * @param {Array} photos Array of photo objects
   * @param {string} granularity Date grouping granularity
   * @returns {Object} Object with date keys and photo arrays
   */
  groupPhotosByDatePeriod(photos, granularity) {
    const groups = {};

    photos.forEach((photo) => {
      let dateKey;
      const date = photo.date_taken
        ? new Date(photo.date_taken)
        : new Date(photo.date_added);

      switch (granularity) {
        case 'day': {
          dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
          break;
        }
        case 'week': {
          const weekStart = this.getWeekStart(date);
          dateKey = weekStart.toISOString().split('T')[0];
          break;
        }
        case 'month': {
          dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          break;
        }
        case 'year': {
          dateKey = String(date.getFullYear());
          break;
        }
        default: {
          dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        }
      }

      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(photo);
    });

    return groups;
  }

  /**
   * Create or update a date-based album
   * @param {string} dateKey Date key for the album
   * @param {Array} photos Photos to include in the album
   * @param {string} granularity Date granularity
   * @returns {Promise<Object>} Album object
   */
  async createOrUpdateDateAlbum(dateKey, photos, granularity) {
    const albumName = this.generateDateAlbumName(dateKey, granularity);
    const albumDescription = this.generateDateAlbumDescription(
      dateKey,
      granularity,
      photos.length
    );

    // Check if album already exists
    const allAlbums = await this.db.getAlbums();
    let album = allAlbums.find((a) => a.name === albumName);

    if (album) {
      // Update existing album
      album.description = albumDescription;
      album.photo_count = photos.length;
      album.date_modified = new Date().toISOString();

      await this.db.updateAlbum(album.id, {
        description: album.description,
        photo_count: album.photo_count,
        date_modified: album.date_modified,
      });
    } else {
      // Create new album
      const albumData = {
        title: albumName,
        date_group: dateKey,
        photo_count: photos.length,
        display_order: await this.getNextDisplayOrder(),
      };

      album = await this.db.insertAlbum(albumData);
    }

    // Update photo-album relationships
    await this.updateAlbumPhotos(album.id, photos);

    return {
      ...album,
      photos: photos,
    };
  }

  /**
   * Generate album name for date period
   * @param {string} dateKey Date key
   * @param {string} granularity Date granularity
   * @returns {string} Generated album name
   */
  generateDateAlbumName(dateKey, granularity) {
    const date = new Date(
      dateKey +
        (granularity === 'year'
          ? '-01-01'
          : granularity === 'month'
            ? '-01'
            : '')
    );

    switch (granularity) {
      case 'day': {
        return date.toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
      }
      case 'week': {
        const weekEnd = new Date(date);
        weekEnd.setDate(weekEnd.getDate() + 6);
        return `Week of ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
      }
      case 'month': {
        return date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
        });
      }
      case 'year': {
        return date.getFullYear().toString();
      }
      default: {
        return dateKey;
      }
    }
  }

  /**
   * Generate album description for date period
   * @param {string} dateKey Date key
   * @param {string} granularity Date granularity
   * @param {number} photoCount Number of photos
   * @returns {string} Generated album description
   */
  generateDateAlbumDescription(dateKey, granularity, photoCount) {
    const photoText = photoCount === 1 ? 'photo' : 'photos';
    const periodText =
      granularity === 'day'
        ? 'day'
        : granularity === 'week'
          ? 'week'
          : granularity === 'month'
            ? 'month'
            : 'year';

    return `${photoCount} ${photoText} from this ${periodText}`;
  }

  /**
   * Update photos in an album
   * @param {number} albumId Album ID
   * @param {Array} photos Array of photo objects
   * @returns {Promise<void>}
   */
  async updateAlbumPhotos(albumId, photos) {
    // Remove existing relationships by getting all photos and removing them one by one
    const existingPhotos = await this.db.getPhotosByAlbumId(albumId);
    for (const photo of existingPhotos) {
      await this.db.removePhotoFromAlbum(albumId, photo.id);
    }

    // Add new relationships
    for (let i = 0; i < photos.length; i++) {
      await this.db.addPhotoToAlbum(albumId, photos[i].id);
    }
  }

  /**
   * Reorder photos in an album
   * @param {number} albumId Album ID
   * @param {Array} photoIds Array of photo IDs in new order
   * @returns {Promise<void>}
   */
  async reorderPhotos(albumId, photoIds) {
    const transaction = this.db.beginTransaction();

    try {
      for (let i = 0; i < photoIds.length; i++) {
        await this.db.updatePhotoOrder(photoIds[i], albumId, i);
      }
      transaction.commit();
    } catch (error) {
      transaction.rollback();
      throw error;
    }
  }

  /**
   * Get album with photos sorted by display order
   * @param {number} albumId Album ID
   * @returns {Promise<Object>} Album with sorted photos
   */
  async getAlbumWithPhotos(albumId) {
    const album = await this.db.getAlbumById(albumId);
    if (!album) {
      throw new Error(`Album with ID ${albumId} not found`);
    }

    const photos = await this.db.getPhotosByAlbumId(albumId);

    return {
      ...album,
      photos: photos,
    };
  }

  /**
   * Create a custom album
   * @param {Object} albumData Album data
   * @returns {Promise<Object>} Created album
   */
  async createCustomAlbum(albumData) {
    const data = {
      ...albumData,
      is_date_album: false,
      photo_count: 0,
    };

    return await this.db.insertAlbum(data);
  }

  /**
   * Add photo to album
   * @param {number} photoId Photo ID
   * @param {number} albumId Album ID
   * @param {number} displayOrder Display order (optional)
   * @returns {Promise<void>}
   */
  async addPhotoToAlbum(photoId, albumId, displayOrder = null) {
    if (displayOrder === null) {
      // Get current max order
      const photos = await this.db.getPhotosByAlbumId(albumId);
      displayOrder = photos.length;
    }

    await this.db.addPhotoToAlbum(albumId, photoId);

    // Update album photo count
    const album = await this.db.getAlbumById(albumId);
    await this.db.updateAlbum(albumId, {
      photo_count: album.photo_count + 1,
      date_modified: new Date().toISOString(),
    });
  }

  /**
   * Remove photo from album
   * @param {number} photoId Photo ID
   * @param {number} albumId Album ID
   * @returns {Promise<void>}
   */
  async removePhotoFromAlbum(photoId, albumId) {
    await this.db.removePhotoFromAlbum(albumId, photoId);

    // Update album photo count
    const album = await this.db.getAlbumById(albumId);
    await this.db.updateAlbum(albumId, {
      photo_count: Math.max(0, album.photo_count - 1),
      date_modified: new Date().toISOString(),
    });

    // Note: Photo reordering within albums not yet implemented in DatabaseService
  }

  /**
   * Delete album and optionally its photos
   * @param {number} albumId Album ID
   * @param {boolean} deletePhotos Whether to delete the photos as well
   * @returns {Promise<void>}
   */
  async deleteAlbum(albumId, deletePhotos = false) {
    if (deletePhotos) {
      // Note: Photo deletion not yet implemented in DatabaseService
      const photos = await this.db.getPhotosByAlbumId(albumId);
      for (const photo of photos) {
        console.warn('Photo deletion not implemented:', photo.id);
      }
    }

    await this.db.deleteAlbum(albumId);
  }

  /**
   * Get all albums with photo counts
   * @param {Object} options Query options
   * @returns {Promise<Array>} Array of albums
   */
  async getAllAlbums() {
    return await this.db.getAlbums();
  }

  /**
   * Search albums by name or description
   * @param {string} query Search query
   * @returns {Promise<Array>} Array of matching albums
   */
  async searchAlbums(query) {
    return await this.db.searchAlbums(query);
  }

  /**
   * Get week start date (Monday)
   * @param {Date} date Input date
   * @returns {Date} Start of week date
   */
  getWeekStart(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    return new Date(d.setDate(diff));
  }

  /**
   * Get statistics for albums
   * @returns {Promise<Object>} Album statistics
   */
  async getAlbumStats() {
    const totalAlbums = await this.db.getAlbumCount();
    const totalPhotos = await this.db.getPhotoCount();
    const dateAlbums = await this.db.getDateAlbumCount();
    const customAlbums = totalAlbums - dateAlbums;

    return {
      totalAlbums,
      totalPhotos,
      dateAlbums,
      customAlbums,
    };
  }

  // Additional methods for test compatibility

  /**
   * Create album (wrapper for createCustomAlbum)
   * @param {Object} albumData Album data
   * @returns {Promise<Object>} Created album
   */
  async createAlbum(albumData) {
    // Validate required fields
    if (!albumData.title && !albumData.name) {
      throw new Error('Album title is required');
    }

    return await this.db.insertAlbum(albumData);
  }

  /**
   * Update album (wrapper for database service)
   * @param {number} albumId Album ID
   * @param {Object} updates Album updates
   * @returns {Promise<void>}
   */
  async updateAlbum(albumId, updates) {
    return await this.db.updateAlbum(albumId, updates);
  }

  /**
   * Get albums (wrapper for getAllAlbums)
   * @param {Object} options Query options
   * @returns {Promise<Array>} Array of albums
   */
  async getAlbums(options = {}) {
    return await this.getAllAlbums(options);
  }

  /**
   * Update album display order
   * @param {Array} orderUpdates Array of {id, display_order} objects
   * @returns {Promise<void>}
   */
  async updateAlbumOrder(orderUpdates) {
    await this.db.updateAlbumDisplayOrder(orderUpdates);
  }

  /**
   * Generate date group key from date
   * @param {Date|string} date Input date
   * @param {string} granularity Date granularity
   * @returns {string} Date group key
   */
  generateDateGroup(date, granularity = 'month') {
    const dateObj = new Date(date);

    switch (granularity) {
      case 'day': {
        return dateObj.toISOString().split('T')[0]; // YYYY-MM-DD
      }
      case 'week': {
        const weekStart = this.getWeekStart(dateObj);
        return weekStart.toISOString().split('T')[0];
      }
      case 'month': {
        return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
      }
      case 'year': {
        return String(dateObj.getFullYear());
      }
      default: {
        return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
      }
    }
  }

  /**
   * Get next display order for new album
   * @returns {Promise<number>} Next display order
   */
  async getNextDisplayOrder() {
    const albums = await this.db.getAlbums();
    if (albums.length === 0) return 0;

    // Sort by display_order and get the highest value
    const sortedAlbums = albums.sort(
      (a, b) => (b.display_order || 0) - (a.display_order || 0)
    );
    return (sortedAlbums[0].display_order || 0) + 1;
  }

  /**
   * Create albums from photos (alias for groupPhotosByDate)
   * @param {Array} photos Array of photo objects
   * @param {string} granularity Date grouping granularity
   * @returns {Promise<Array>} Array of created albums
   */
  async createAlbumsFromPhotos(photos, granularity = 'month') {
    return await this.groupPhotosByDate(photos, granularity);
  }

  /**
   * Add multiple photos to an album
   * @param {number} albumId Album ID
   * @param {Array} photos Array of photo objects
   * @returns {Promise<void>}
   */
  async addPhotosToAlbum(albumId, photos) {
    // Get current album info
    const album = await this.db.getAlbumById(albumId);

    // Add each photo to the album
    for (const photo of photos) {
      await this.db.addPhotoToAlbum(albumId, photo.id);
    }

    // Update album photo count in a single call
    await this.db.updateAlbum(albumId, {
      photo_count: album.photo_count + photos.length,
      date_modified: new Date().toISOString(),
    });
  }

  /**
   * Create multiple albums in a transaction
   * @param {Array} albums Array of album data objects
   * @returns {Promise<Array>} Array of created albums
   */
  async createMultipleAlbums(albums) {
    this.db.beginTransaction();
    const results = [];

    try {
      for (const albumData of albums) {
        const album = await this.db.insertAlbum(albumData);
        results.push(album);
      }
      this.db.commitTransaction();
      return results;
    } catch (error) {
      this.db.rollbackTransaction();
      throw error;
    }
  }
}
