-- Photo Album Organizer Database Schema
-- SQLite database for storing photo metadata and album organization

-- Photos table - stores metadata about individual photos
CREATE TABLE IF NOT EXISTS photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_path TEXT NOT NULL UNIQUE,
    file_name TEXT NOT NULL,
    file_size INTEGER,
    date_taken DATETIME,
    date_added DATETIME DEFAULT CURRENT_TIMESTAMP,
    width INTEGER,
    height INTEGER,
    mime_type TEXT,
    exif_data TEXT, -- JSON string of EXIF data
    thumbnail_path TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Albums table - stores album information and display order
CREATE TABLE IF NOT EXISTS albums (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date_group TEXT NOT NULL, -- Date grouping key (e.g., "2025-09", "2025-09-25")
    display_order INTEGER NOT NULL DEFAULT 0,
    photo_count INTEGER DEFAULT 0,
    cover_photo_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cover_photo_id) REFERENCES photos(id)
);

-- Photo-Album relationship table (many-to-many, but simplified for date-based grouping)
CREATE TABLE IF NOT EXISTS album_photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    album_id INTEGER NOT NULL,
    photo_id INTEGER NOT NULL,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE,
    FOREIGN KEY (photo_id) REFERENCES photos(id) ON DELETE CASCADE,
    UNIQUE(album_id, photo_id)
);

-- User preferences table - stores UI state and preferences
CREATE TABLE IF NOT EXISTS user_preferences (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_photos_date_taken ON photos(date_taken);
CREATE INDEX IF NOT EXISTS idx_photos_file_path ON photos(file_path);
CREATE INDEX IF NOT EXISTS idx_albums_date_group ON albums(date_group);
CREATE INDEX IF NOT EXISTS idx_albums_display_order ON albums(display_order);
CREATE INDEX IF NOT EXISTS idx_album_photos_album_id ON album_photos(album_id);
CREATE INDEX IF NOT EXISTS idx_album_photos_photo_id ON album_photos(photo_id);

-- Triggers to update timestamps
CREATE TRIGGER IF NOT EXISTS update_photos_timestamp 
    AFTER UPDATE ON photos
    BEGIN
        UPDATE photos SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

CREATE TRIGGER IF NOT EXISTS update_albums_timestamp 
    AFTER UPDATE ON albums
    BEGIN
        UPDATE albums SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;

-- Trigger to update album photo count
CREATE TRIGGER IF NOT EXISTS update_album_photo_count_insert
    AFTER INSERT ON album_photos
    BEGIN
        UPDATE albums 
        SET photo_count = (
            SELECT COUNT(*) FROM album_photos WHERE album_id = NEW.album_id
        )
        WHERE id = NEW.album_id;
    END;

CREATE TRIGGER IF NOT EXISTS update_album_photo_count_delete
    AFTER DELETE ON album_photos
    BEGIN
        UPDATE albums 
        SET photo_count = (
            SELECT COUNT(*) FROM album_photos WHERE album_id = OLD.album_id
        )
        WHERE id = OLD.album_id;
    END;