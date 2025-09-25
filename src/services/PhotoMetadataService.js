import ExifReader from 'exifreader';

/**
 * Service for extracting and processing photo metadata
 */
export class PhotoMetadataService {
  constructor() {
    this.supportedFormats = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/bmp',
      'image/tiff',
    ];
  }

  /**
   * Process multiple files and extract metadata
   * @param {FileList|Array} files Files to process
   * @param {Object} options Processing options
   * @returns {Promise<Array>} Array of processed file results
   */
  async processFiles(files, options = {}) {
    const results = [];
    const filesArray = Array.from(files);
    const validFiles = this.filterImageFiles(filesArray);

    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];

      try {
        const result = await this.processFile(file);
        results.push(result);

        // Call progress callback if provided
        if (options.onProgress) {
          options.onProgress(i + 1, validFiles.length);
        }
      } catch (error) {
        results.push({
          file_name: file.name,
          error: error,
          skipped: true,
        });
      }
    }

    return results;
  }

  /**
   * Process a single file and extract metadata
   * @param {File} file File to process
   * @param {DatabaseService} databaseService Optional database service for duplicate check
   * @returns {Promise<Object>} Processed file result
   */
  async processFile(file, databaseService = null) {
    try {
      // Check for duplicates if database service provided
      if (databaseService && (await databaseService.photoExists(file.name))) {
        return {
          file_name: file.name,
          skipped: true,
          reason: 'File already exists',
        };
      }

      // Extract basic metadata
      const basicMetadata = await this.extractBasicMetadata(file);

      // Extract EXIF data
      const arrayBuffer = await file.arrayBuffer();
      const exifData = this.extractExifData(arrayBuffer);

      // Generate thumbnail if needed
      const thumbnailData = await this.generateThumbnail(file);

      return {
        ...basicMetadata,
        ...exifData,
        ...thumbnailData,
        processed: true,
      };
    } catch (error) {
      return {
        file_name: file.name,
        error: error,
        skipped: true,
      };
    }
  }

  /**
   * Filter files to only include supported image formats
   * @param {Array} files Array of File objects
   * @returns {Array} Filtered array of image files
   */
  filterImageFiles(files) {
    return files.filter((file) =>
      this.supportedFormats.includes(file.type.toLowerCase())
    );
  }

  /**
   * Extract basic file metadata
   * @param {File} file File object
   * @returns {Promise<Object>} Basic metadata object
   */
  async extractBasicMetadata(file) {
    return {
      file_name: file.name,
      file_size: file.size,
      mime_type: file.type,
      file_path: file.name, // Will be updated when file is actually stored
      date_added: new Date().toISOString(),
    };
  }

  /**
   * Extract EXIF data from image file
   * @param {ArrayBuffer} arrayBuffer Image file data
   * @returns {Object} EXIF metadata object
   */
  extractExifData(arrayBuffer) {
    try {
      const tags = ExifReader.load(arrayBuffer);

      const exifData = {
        date_taken: this.parseExifDate(
          tags.DateTime?.description || tags.DateTimeOriginal?.description
        ),
        width: this.parseInteger(
          tags.ExifImageWidth?.description || tags.ImageWidth?.description
        ),
        height: this.parseInteger(
          tags.ExifImageHeight?.description || tags.ImageLength?.description
        ),
        camera_make: tags.Make?.description,
        camera_model: tags.Model?.description,
        iso: this.parseInteger(tags.ISOSpeedRatings?.description),
        aperture: tags.FNumber?.description,
        shutter_speed: tags.ExposureTime?.description,
        focal_length: tags.FocalLength?.description,
        latitude: this.parseGPSCoordinate(tags.GPSLatitude?.description),
        longitude: this.parseGPSCoordinate(tags.GPSLongitude?.description),
      };

      return {
        date_taken: exifData.date_taken,
        width: exifData.width,
        height: exifData.height,
        exif_data: JSON.stringify(exifData),
      };
    } catch (error) {
      // Return default values if EXIF extraction fails
      return {
        date_taken: null,
        width: null,
        height: null,
        exif_data: JSON.stringify({}),
      };
    }
  }

  /**
   * Parse EXIF date string to ISO format
   * @param {string} dateString EXIF date string
   * @returns {string|null} ISO date string or null
   */
  parseExifDate(dateString) {
    if (!dateString) return null;

    try {
      // Handle EXIF date format: "2025:09:25 10:30:00"
      if (dateString.includes(':') && dateString.includes(' ')) {
        const [datePart, timePart] = dateString.split(' ');
        const [year, month, day] = datePart.split(':');
        const isoString = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${timePart}`;

        const date = new Date(isoString);
        return date.toISOString();
      }

      // Handle ISO format
      const date = new Date(dateString);
      if (!isNaN(date.getTime())) {
        return date.toISOString();
      }

      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Parse integer from EXIF value
   * @param {string} value EXIF value
   * @returns {number|null} Parsed integer or null
   */
  parseInteger(value) {
    if (!value) return null;
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? null : parsed;
  }

  /**
   * Parse GPS coordinate from EXIF
   * @param {string} coordinate GPS coordinate string
   * @returns {number|null} Decimal coordinate or null
   */
  parseGPSCoordinate(coordinate) {
    if (!coordinate) return null;

    try {
      const parsed = parseFloat(coordinate);
      return isNaN(parsed) ? null : parsed;
    } catch (error) {
      return null;
    }
  }

  /**
   * Generate thumbnail for image
   * @param {File} file Image file
   * @param {Object} options Thumbnail options
   * @returns {Promise<Object>} Thumbnail data
   */
  async generateThumbnail(file, options = {}) {
    const { maxWidth = 200, maxHeight = 200, quality = 0.8 } = options;

    return new Promise((resolve) => {
      const img = new Image();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      img.onload = () => {
        // Calculate thumbnail dimensions
        let { width, height } = img;

        if (width > height) {
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = (width * maxHeight) / height;
            height = maxHeight;
          }
        }

        // Set canvas size and draw image
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to data URL
        const thumbnailData = canvas.toDataURL('image/jpeg', quality);

        resolve({
          thumbnail_data: thumbnailData,
          thumbnail_width: width,
          thumbnail_height: height,
        });
      };

      img.onerror = () => {
        resolve({
          thumbnail_data: null,
          thumbnail_width: null,
          thumbnail_height: null,
        });
      };

      // Load image from file
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Normalize file path for cross-platform compatibility
   * @param {string} path File path
   * @returns {string} Normalized path
   */
  normalizePath(path) {
    return path.replace(/\\/g, '/');
  }

  /**
   * Get supported file extensions
   * @returns {Array} Array of supported extensions
   */
  getSupportedExtensions() {
    return ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff'];
  }

  /**
   * Check if file type is supported
   * @param {string} mimeType File MIME type
   * @returns {boolean} True if supported
   */
  isSupported(mimeType) {
    return this.supportedFormats.includes(mimeType.toLowerCase());
  }

  /**
   * Extract metadata from a single file (wrapper for processFile)
   * @param {File} file File to extract metadata from
   * @returns {Promise<Object>} Extracted metadata
   */
  async extractMetadata(file) {
    const result = await this.processFile(file);
    if (result.error) {
      throw result.error;
    }
    return result;
  }
}
