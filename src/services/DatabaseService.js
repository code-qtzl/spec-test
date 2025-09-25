import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { resolve } from 'path';

/**
 * Database service for SQLite operations
 */
export class DatabaseService {
  constructor(dbPath = 'photo_organizer.db') {
    this.dbPath = dbPath;
    this.db = null;
  }

  /**
   * Connect to the database
   * @returns {Promise<void>}
   */
  async connect() {
    if (!this.db) {
      this.db = new Database(this.dbPath);
    }
  }

  /**
   * Initialize database connection and create tables
   * @returns {Promise<void>}
   */
  async initialize() {
    if (!this.db) {
      await this.connect();
    }

    try {
      const schemaPath = resolve('src/database/schema.sql');
      const schemaSQL = readFileSync(schemaPath, 'utf8');

      // Execute the entire schema as one block - SQLite can handle multiple statements
      this.db.exec(schemaSQL);

      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Database initialization failed:', error);
      throw error;
    }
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
    try {
      const stmt = this.db.prepare(`
        INSERT INTO photos (
          file_path, file_name, file_size, date_taken, width, height,
          mime_type, exif_data, thumbnail_path
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const result = stmt.run(
        photoData.file_path,
        photoData.file_name,
        photoData.file_size,
        photoData.date_taken,
        photoData.width,
        photoData.height,
        photoData.mime_type,
        photoData.exif_data,
        photoData.thumbnail_path
      );

      return { id: result.lastInsertRowid, ...photoData };
    } catch (error) {
      console.error('Error inserting photo:', error);
      throw error;
    }
  }

  /**
   * Check if photo exists by file path
   * @param {string} filePath Photo file path
   * @returns {Promise<boolean>} True if photo exists
   */
  async photoExists(filePath) {
    try {
      const stmt = this.db.prepare('SELECT id FROM photos WHERE file_path = ?');
      const result = stmt.get(filePath);
      return !!result;
    } catch (error) {
      console.error('Error checking photo existence:', error);
      throw error;
    }
  }

  /**
   * Get photo by ID
   * @param {number} photoId Photo ID
   * @returns {Promise<Object|null>} Photo object or null
   */
  async getPhotoById(photoId) {
    try {
      const stmt = this.db.prepare('SELECT * FROM photos WHERE id = ?');
      return stmt.get(photoId) || null;
    } catch (error) {
      console.error('Error getting photo by ID:', error);
      throw error;
    }
  }

  /**
   * Get photos by album ID
   * @param {number} albumId Album ID
   * @returns {Promise<Array>} Array of photo objects
   */
  async getPhotosByAlbumId(albumId) {
    try {
      const stmt = this.db.prepare(`
        SELECT p.* FROM photos p
        JOIN album_photos ap ON p.id = ap.photo_id
        WHERE ap.album_id = ?
        ORDER BY p.date_taken DESC, p.file_name ASC
      `);
      return stmt.all(albumId);
    } catch (error) {
      console.error('Error getting photos by album ID:', error);
      throw error;
    }
  }

  /**
   * Insert a new album record
   * @param {Object} albumData Album data object
   * @returns {Promise<Object>} Inserted album with ID
   */
  async insertAlbum(albumData) {
    try {
      const stmt = this.db.prepare(`
        INSERT INTO albums (
          title, date_group, display_order, photo_count, cover_photo_id
        ) VALUES (?, ?, ?, ?, ?)
      `);

      const result = stmt.run(
        albumData.title,
        albumData.date_group,
        albumData.display_order,
        albumData.photo_count || 0,
        albumData.cover_photo_id
      );

      return { id: result.lastInsertRowid, ...albumData };
    } catch (error) {
      console.error('Error inserting album:', error);
      throw error;
    }
  }

  /**
   * Update album record
   * @param {number} albumId Album ID
   * @param {Object} updates Update data
   * @returns {Promise<boolean>} True if update successful
   */
  async updateAlbum(albumId, updates) {
    try {
      const keys = Object.keys(updates);
      const values = Object.values(updates);
      const setClause = keys.map((key) => `${key} = ?`).join(', ');

      const stmt = this.db.prepare(`
        UPDATE albums SET ${setClause}, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `);

      const result = stmt.run(...values, albumId);
      return result.changes > 0;
    } catch (error) {
      console.error('Error updating album:', error);
      throw error;
    }
  }

  /**
   * Delete album record
   * @param {number} albumId Album ID
   * @returns {Promise<boolean>} True if delete successful
   */
  async deleteAlbum(albumId) {
    try {
      const stmt = this.db.prepare('DELETE FROM albums WHERE id = ?');
      const result = stmt.run(albumId);
      return result.changes > 0;
    } catch (error) {
      console.error('Error deleting album:', error);
      throw error;
    }
  }

  /**
   * Get all albums ordered by display order
   * @returns {Promise<Array>} Array of album objects
   */
  async getAlbums() {
    try {
      const stmt = this.db.prepare(`
        SELECT * FROM albums 
        ORDER BY display_order ASC, created_at DESC
      `);
      return stmt.all();
    } catch (error) {
      console.error('Error getting albums:', error);
      throw error;
    }
  }

  /**
   * Get album by ID
   * @param {number} albumId Album ID
   * @returns {Promise<Object|null>} Album object or null
   */
  async getAlbumById(albumId) {
    try {
      const stmt = this.db.prepare('SELECT * FROM albums WHERE id = ?');
      return stmt.get(albumId) || null;
    } catch (error) {
      console.error('Error getting album by ID:', error);
      throw error;
    }
  }

  /**
   * Update album display order
   * @param {Array} orderUpdates Array of {id, display_order} objects
   * @returns {Promise<boolean>} True if all updates successful
   */
  async updateAlbumDisplayOrder(orderUpdates) {
    try {
      const updateStmt = this.db.prepare(`
        UPDATE albums SET display_order = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `);

      this.db.transaction(() => {
        for (const update of orderUpdates) {
          updateStmt.run(update.display_order, update.id);
        }
      })();

      return true;
    } catch (error) {
      console.error('Error updating album display order:', error);
      throw error;
    }
  }

  /**
   * Add photo to album (create relationship)
   * @param {number} albumId Album ID
   * @param {number} photoId Photo ID
   * @returns {Promise<boolean>} True if relationship created
   */
  async addPhotoToAlbum(albumId, photoId) {
    try {
      const stmt = this.db.prepare(`
        INSERT OR IGNORE INTO album_photos (album_id, photo_id)
        VALUES (?, ?)
      `);

      const result = stmt.run(albumId, photoId);
      return result.changes > 0;
    } catch (error) {
      console.error('Error adding photo to album:', error);
      throw error;
    }
  }

  /**
   * Remove photo from album
   * @param {number} albumId Album ID
   * @param {number} photoId Photo ID
   * @returns {Promise<boolean>} True if relationship removed
   */
  async removePhotoFromAlbum(albumId, photoId) {
    try {
      const stmt = this.db.prepare(`
        DELETE FROM album_photos 
        WHERE album_id = ? AND photo_id = ?
      `);

      const result = stmt.run(albumId, photoId);
      return result.changes > 0;
    } catch (error) {
      console.error('Error removing photo from album:', error);
      throw error;
    }
  }

  /**
   * Get user preference value
   * @param {string} key Preference key
   * @returns {Promise<string|null>} Preference value or null
   */
  async getUserPreference(key) {
    try {
      const stmt = this.db.prepare(
        'SELECT value FROM user_preferences WHERE key = ?'
      );
      const result = stmt.get(key);
      return result ? result.value : null;
    } catch (error) {
      console.error('Error getting user preference:', error);
      throw error;
    }
  }

  /**
   * Set user preference value
   * @param {string} key Preference key
   * @param {string} value Preference value
   * @returns {Promise<boolean>} True if preference saved
   */
  async setUserPreference(key, value) {
    try {
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO user_preferences (key, value)
        VALUES (?, ?)
      `);

      const result = stmt.run(key, value);
      return result.changes > 0;
    } catch (error) {
      console.error('Error setting user preference:', error);
      throw error;
    }
  }

  /**
   * Begin database transaction
   */
  beginTransaction() {
    if (this.db) {
      this.db.exec('BEGIN');
    }
  }

  /**
   * Commit database transaction
   */
  commitTransaction() {
    if (this.db) {
      this.db.exec('COMMIT');
    }
  }

  /**
   * Rollback database transaction
   */
  rollbackTransaction() {
    if (this.db) {
      this.db.exec('ROLLBACK');
    }
  }

  /**
   * Execute custom SQL query
   * @param {string} sql SQL query
   * @param {Array} params Query parameters
   * @returns {Array} Query results
   */
  query(sql, params = []) {
    try {
      const stmt = this.db.prepare(sql);
      return stmt.all(...params);
    } catch (error) {
      console.error('Error executing query:', error);
      throw error;
    }
  }
}
