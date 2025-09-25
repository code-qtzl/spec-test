import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PhotoMetadataService } from '../../src/services/PhotoMetadataService.js';

describe('Photo Import Functionality', () => {
  let photoMetadataService;
  let databaseService;
  let mockFileInput;

  beforeEach(async () => {
    // Mock database service
    databaseService = {
      insertPhoto: vi.fn().mockResolvedValue({ id: 1 }),
      photoExists: vi.fn().mockResolvedValue(false),
    };

    photoMetadataService = new PhotoMetadataService();

    // Mock file input element
    mockFileInput = {
      files: [],
      click: vi.fn(),
      addEventListener: vi.fn(),
    };

    // Mock File API
    global.File = vi.fn().mockImplementation((parts, name, options) => ({
      name,
      size: 1024000,
      type: options?.type || 'image/jpeg',
      lastModified: Date.now(),
      arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(1024)),
    }));

    // Mock FileReader
    global.FileReader = vi.fn().mockImplementation(() => ({
      readAsArrayBuffer: vi.fn(),
      result: new ArrayBuffer(1024),
      onload: null,
      onerror: null,
    }));
  });

  it('should trigger file selection dialog', () => {
    const importButton = { addEventListener: vi.fn() };
    
    // Simulate import button click
    const clickHandler = importButton.addEventListener.mock.calls[0]?.[1];
    if (clickHandler) {
      clickHandler();
    }

    // Should trigger file input click
    expect(mockFileInput.click).toHaveBeenCalled();
  });

  it('should process selected image files', async () => {
    const mockFiles = [
      new File(['image data'], 'photo1.jpg', { type: 'image/jpeg' }),
      new File(['image data'], 'photo2.png', { type: 'image/png' }),
    ];

    const results = await photoMetadataService.processFiles(mockFiles);

    expect(results).toHaveLength(2);
    expect(results[0].file_name).toBe('photo1.jpg');
    expect(results[1].file_name).toBe('photo2.png');
  });

  it('should filter out non-image files', async () => {
    const mockFiles = [
      new File(['image data'], 'photo1.jpg', { type: 'image/jpeg' }),
      new File(['text data'], 'document.txt', { type: 'text/plain' }),
      new File(['image data'], 'photo2.png', { type: 'image/png' }),
    ];

    const validFiles = photoMetadataService.filterImageFiles(mockFiles);

    expect(validFiles).toHaveLength(2);
    expect(validFiles[0].name).toBe('photo1.jpg');
    expect(validFiles[1].name).toBe('photo2.png');
  });

  it('should extract metadata from image files', async () => {
    const mockFile = new File(['image data'], 'photo1.jpg', { type: 'image/jpeg' });
    
    const metadata = await photoMetadataService.extractMetadata(mockFile);

    expect(metadata).toMatchObject({
      file_name: 'photo1.jpg',
      file_size: expect.any(Number),
      mime_type: 'image/jpeg',
    });
  });

  it('should handle duplicate file imports', async () => {
    databaseService.photoExists.mockResolvedValue(true);

    const mockFile = new File(['image data'], 'existing_photo.jpg', { type: 'image/jpeg' });
    
    const result = await photoMetadataService.processFile(mockFile, databaseService);

    expect(result.skipped).toBe(true);
    expect(result.reason).toBe('File already exists');
    expect(databaseService.insertPhoto).not.toHaveBeenCalled();
  });

  it('should provide import progress feedback', async () => {
    const mockFiles = Array(5).fill(null).map((_, i) => 
      new File(['image data'], `photo${i + 1}.jpg`, { type: 'image/jpeg' })
    );

    const progressCallback = vi.fn();
    
    await photoMetadataService.processFiles(mockFiles, { onProgress: progressCallback });

    // Should call progress callback for each file
    expect(progressCallback).toHaveBeenCalledTimes(5);
    expect(progressCallback).toHaveBeenLastCalledWith(5, 5); // (completed, total)
  });

  it('should handle corrupted or invalid image files', async () => {
    const corruptedFile = new File(['invalid data'], 'corrupted.jpg', { type: 'image/jpeg' });
    
    // Mock failed metadata extraction
    vi.spyOn(photoMetadataService, 'extractMetadata').mockRejectedValue(new Error('Invalid image'));

    const result = await photoMetadataService.processFile(corruptedFile, databaseService);

    expect(result.error).toBeDefined();
    expect(result.error.message).toBe('Invalid image');
    expect(databaseService.insertPhoto).not.toHaveBeenCalled();
  });
});