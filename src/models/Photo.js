/**
 * Photo model class representing an individual photo with metadata
 */
export class Photo {
  constructor(data = {}) {
    this.id = data.id || null;
    this.file_path = data.file_path || '';
    this.file_name = data.file_name || '';
    this.file_size = data.file_size || 0;
    this.date_taken = data.date_taken || null;
    this.date_added = data.date_added || new Date().toISOString();
    this.width = data.width || null;
    this.height = data.height || null;
    this.mime_type = data.mime_type || '';
    this.exif_data = data.exif_data || null;
    this.thumbnail_path = data.thumbnail_path || null;
    this.created_at = data.created_at || new Date().toISOString();
    this.updated_at = data.updated_at || new Date().toISOString();
  }

  /**
   * Validate photo data
   * @returns {Object} Validation result with isValid boolean and errors array
   */
  validate() {
    const errors = [];

    if (!this.file_path) {
      errors.push('File path is required');
    }

    if (!this.file_name) {
      errors.push('File name is required');
    }

    if (this.file_size <= 0) {
      errors.push('File size must be greater than 0');
    }

    if (!this.mime_type || !this.mime_type.startsWith('image/')) {
      errors.push('Invalid or missing image mime type');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get formatted file size in human-readable format
   * @returns {string} Formatted file size
   */
  getFormattedFileSize() {
    const bytes = this.file_size;
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Get photo dimensions as string
   * @returns {string} Dimensions string like "1920x1080"
   */
  getDimensions() {
    if (!this.width || !this.height) {
      return 'Unknown';
    }
    return `${this.width}x${this.height}`;
  }

  /**
   * Get formatted date taken
   * @returns {string} Formatted date string
   */
  getFormattedDateTaken() {
    if (!this.date_taken) {
      return 'Unknown date';
    }

    try {
      const date = new Date(this.date_taken);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (error) {
      return 'Invalid date';
    }
  }

  /**
   * Check if photo has GPS coordinates
   * @returns {boolean} True if GPS data is available
   */
  hasGPSData() {
    try {
      const exif =
        typeof this.exif_data === 'string'
          ? JSON.parse(this.exif_data)
          : this.exif_data;

      return exif && exif.latitude && exif.longitude;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get GPS coordinates
   * @returns {Object|null} GPS coordinates {latitude, longitude} or null
   */
  getGPSCoordinates() {
    if (!this.hasGPSData()) {
      return null;
    }

    try {
      const exif =
        typeof this.exif_data === 'string'
          ? JSON.parse(this.exif_data)
          : this.exif_data;

      return {
        latitude: exif.latitude,
        longitude: exif.longitude,
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Convert photo instance to plain object for database storage
   * @returns {Object} Plain object representation
   */
  toJSON() {
    return {
      id: this.id,
      file_path: this.file_path,
      file_name: this.file_name,
      file_size: this.file_size,
      date_taken: this.date_taken,
      date_added: this.date_added,
      width: this.width,
      height: this.height,
      mime_type: this.mime_type,
      exif_data:
        typeof this.exif_data === 'object'
          ? JSON.stringify(this.exif_data)
          : this.exif_data,
      thumbnail_path: this.thumbnail_path,
      created_at: this.created_at,
      updated_at: this.updated_at,
    };
  }

  /**
   * Create Photo instance from database row
   * @param {Object} row Database row object
   * @returns {Photo} Photo instance
   */
  static fromRow(row) {
    return new Photo({
      ...row,
      exif_data: row.exif_data ? JSON.parse(row.exif_data) : null,
    });
  }
}
