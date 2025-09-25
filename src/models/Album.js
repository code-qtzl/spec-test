/**
 * Album model class representing a collection of photos grouped by date
 */
export class Album {
  constructor(data = {}) {
    this.id = data.id || null;
    this.title = data.title || '';
    this.date_group = data.date_group || '';
    this.display_order = data.display_order || 0;
    this.photo_count = data.photo_count || 0;
    this.cover_photo_id = data.cover_photo_id || null;
    this.created_at = data.created_at || new Date().toISOString();
    this.updated_at = data.updated_at || new Date().toISOString();
  }

  /**
   * Validate album data
   * @returns {Object} Validation result with isValid boolean and errors array
   */
  validate() {
    const errors = [];

    if (!this.title) {
      errors.push('Album title is required');
    }

    if (!this.date_group) {
      errors.push('Date group is required');
    }

    if (this.display_order < 0) {
      errors.push('Display order must be non-negative');
    }

    if (this.photo_count < 0) {
      errors.push('Photo count must be non-negative');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get formatted title for display
   * @returns {string} Formatted album title
   */
  getFormattedTitle() {
    if (this.date_group === 'unknown') {
      return 'Unknown Date';
    }

    try {
      // Parse date group format like "2025-09" or "2025-09-25"
      const parts = this.date_group.split('-');
      const year = parseInt(parts[0]);
      const month = parseInt(parts[1]);
      const day = parts[2] ? parseInt(parts[2]) : null;

      const monthNames = [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December',
      ];

      if (day) {
        const date = new Date(year, month - 1, day);
        return date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
      } else {
        return `${monthNames[month - 1]} ${year}`;
      }
    } catch (error) {
      return this.title || 'Untitled Album';
    }
  }

  /**
   * Get photo count with pluralization
   * @returns {string} Photo count string like "5 photos" or "1 photo"
   */
  getPhotoCountText() {
    if (this.photo_count === 0) {
      return 'No photos';
    } else if (this.photo_count === 1) {
      return '1 photo';
    } else {
      return `${this.photo_count} photos`;
    }
  }

  /**
   * Check if album is empty
   * @returns {boolean} True if album has no photos
   */
  isEmpty() {
    return this.photo_count === 0;
  }

  /**
   * Get date range information for the album
   * @returns {Object} Date range with start and end dates
   */
  getDateRange() {
    if (this.date_group === 'unknown') {
      return { start: null, end: null };
    }

    try {
      const parts = this.date_group.split('-');
      const year = parseInt(parts[0]);
      const month = parseInt(parts[1]);

      if (parts[2]) {
        // Specific day
        const day = parseInt(parts[2]);
        const date = new Date(year, month - 1, day);
        return { start: date, end: date };
      } else {
        // Month range
        const start = new Date(year, month - 1, 1);
        const end = new Date(year, month, 0); // Last day of the month
        return { start, end };
      }
    } catch (error) {
      return { start: null, end: null };
    }
  }

  /**
   * Generate CSS classes for album styling
   * @returns {string} Space-separated CSS class names
   */
  getCSSClasses() {
    const classes = ['album'];

    if (this.isEmpty()) {
      classes.push('album--empty');
    }

    if (this.date_group === 'unknown') {
      classes.push('album--unknown-date');
    }

    return classes.join(' ');
  }

  /**
   * Create a new album with photos from a specific date group
   * @param {string} dateGroup Date group identifier
   * @param {Array} photos Array of photos for this album
   * @returns {Album} New album instance
   */
  static createFromPhotos(dateGroup, photos = []) {
    const album = new Album({
      date_group: dateGroup,
      title: Album.generateTitleFromDateGroup(dateGroup),
      photo_count: photos.length,
      display_order: Album.calculateDisplayOrder(dateGroup),
    });

    // Set cover photo (first photo in the group)
    if (photos.length > 0) {
      album.cover_photo_id = photos[0].id;
    }

    return album;
  }

  /**
   * Generate album title from date group
   * @param {string} dateGroup Date group identifier
   * @returns {string} Generated title
   */
  static generateTitleFromDateGroup(dateGroup) {
    if (dateGroup === 'unknown') {
      return 'Unknown Date';
    }

    try {
      const parts = dateGroup.split('-');
      const year = parseInt(parts[0]);
      const month = parseInt(parts[1]);

      const monthNames = [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December',
      ];

      if (parts[2]) {
        const day = parseInt(parts[2]);
        const date = new Date(year, month - 1, day);
        return date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
      } else {
        return `${monthNames[month - 1]} ${year}`;
      }
    } catch (error) {
      return 'Untitled Album';
    }
  }

  /**
   * Calculate display order based on date group (newer first)
   * @param {string} dateGroup Date group identifier
   * @returns {number} Display order value
   */
  static calculateDisplayOrder(dateGroup) {
    if (dateGroup === 'unknown') {
      return 999999; // Show unknown date albums last
    }

    try {
      // Convert date group to timestamp for ordering
      const parts = dateGroup.split('-');
      const year = parseInt(parts[0]);
      const month = parseInt(parts[1]);
      const day = parts[2] ? parseInt(parts[2]) : 1;

      const date = new Date(year, month - 1, day);
      // Invert timestamp so newer dates have lower order (appear first)
      return Math.floor(
        (new Date('2100-01-01').getTime() - date.getTime()) / 1000
      );
    } catch (error) {
      return 999999;
    }
  }

  /**
   * Convert album instance to plain object for database storage
   * @returns {Object} Plain object representation
   */
  toJSON() {
    return {
      id: this.id,
      title: this.title,
      date_group: this.date_group,
      display_order: this.display_order,
      photo_count: this.photo_count,
      cover_photo_id: this.cover_photo_id,
      created_at: this.created_at,
      updated_at: this.updated_at,
    };
  }

  /**
   * Create Album instance from database row
   * @param {Object} row Database row object
   * @returns {Album} Album instance
   */
  static fromRow(row) {
    return new Album(row);
  }
}
