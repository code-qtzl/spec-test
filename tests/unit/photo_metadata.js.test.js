import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PhotoMetadataService } from '../../src/services/PhotoMetadataService.js';

describe('Photo Metadata Extraction', () => {
  let photoMetadataService;

  beforeEach(() => {
    photoMetadataService = new PhotoMetadataService();

    // Mock ExifReader
    global.ExifReader = {
      load: vi.fn().mockReturnValue({
        'DateTime': { description: '2025:09:25 10:30:00' },
        'ExifImageWidth': { description: '1920' },
        'ExifImageHeight': { description: '1080' },
        'Make': { description: 'Canon' },
        'Model': { description: 'EOS R5' },
        'GPS': {
          'GPSLatitude': { description: '37.7749' },
          'GPSLongitude': { description: '-122.4194' },
        },
      }),
    };
  });

  it('should extract basic file metadata', async () => {
    const mockFile = {
      name: 'test_photo.jpg',
      size: 2048000,
      type: 'image/jpeg',
      lastModified: 1695648000000,
    };

    const metadata = await photoMetadataService.extractBasicMetadata(mockFile);

    expect(metadata).toMatchObject({
      file_name: 'test_photo.jpg',
      file_size: 2048000,
      mime_type: 'image/jpeg',
    });
  });

  it('should extract EXIF date information', async () => {
    const mockArrayBuffer = new ArrayBuffer(1024);
    
    const exifData = photoMetadataService.extractExifData(mockArrayBuffer);

    expect(exifData.date_taken).toBe('2025-09-25T10:30:00.000Z');
    expect(exifData.width).toBe(1920);
    expect(exifData.height).toBe(1080);
  });

  it('should extract camera information from EXIF', async () => {
    const mockArrayBuffer = new ArrayBuffer(1024);
    
    const exifData = photoMetadataService.extractExifData(mockArrayBuffer);

    expect(exifData.camera_make).toBe('Canon');
    expect(exifData.camera_model).toBe('EOS R5');
  });

  it('should extract GPS coordinates when available', async () => {
    const mockArrayBuffer = new ArrayBuffer(1024);
    
    const exifData = photoMetadataService.extractExifData(mockArrayBuffer);

    expect(exifData.latitude).toBe(37.7749);
    expect(exifData.longitude).toBe(-122.4194);
  });

  it('should handle files without EXIF data', async () => {
    global.ExifReader.load.mockReturnValue({});

    const mockArrayBuffer = new ArrayBuffer(1024);
    const exifData = photoMetadataService.extractExifData(mockArrayBuffer);

    expect(exifData.date_taken).toBeNull();
    expect(exifData.width).toBeNull();
    expect(exifData.height).toBeNull();
  });

  it('should parse date formats correctly', () => {
    const testCases = [
      { input: '2025:09:25 10:30:00', expected: '2025-09-25T10:30:00.000Z' },
      { input: '2025-09-25T10:30:00Z', expected: '2025-09-25T10:30:00.000Z' },
      { input: 'invalid date', expected: null },
    ];

    testCases.forEach(({ input, expected }) => {
      const result = photoMetadataService.parseExifDate(input);
      expect(result).toBe(expected);
    });
  });

  it('should generate thumbnail metadata', async () => {
    const mockFile = {
      name: 'photo.jpg',
      arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(1024)),
    };

    const thumbnailData = await photoMetadataService.generateThumbnail(mockFile, {
      maxWidth: 200,
      maxHeight: 200,
      quality: 0.8,
    });

    expect(thumbnailData).toMatchObject({
      thumbnail_data: expect.any(String), // Base64 data URL
      thumbnail_width: expect.any(Number),
      thumbnail_height: expect.any(Number),
    });
  });

  it('should handle corrupted EXIF data gracefully', async () => {
    global.ExifReader.load.mockImplementation(() => {
      throw new Error('Invalid EXIF data');
    });

    const mockArrayBuffer = new ArrayBuffer(1024);
    
    expect(() => {
      photoMetadataService.extractExifData(mockArrayBuffer);
    }).not.toThrow();

    const result = photoMetadataService.extractExifData(mockArrayBuffer);
    expect(result).toMatchObject({
      date_taken: null,
      width: null,
      height: null,
    });
  });

  it('should normalize file paths correctly', () => {
    const testPaths = [
      '/Users/test/Photos/vacation.jpg',
      'C:\\Users\\test\\Photos\\vacation.jpg',
      'vacation.jpg',
    ];

    testPaths.forEach(path => {
      const normalized = photoMetadataService.normalizePath(path);
      expect(normalized).toBe(path.replace(/\\/g, '/'));
    });
  });
});