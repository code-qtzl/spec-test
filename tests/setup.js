// Test setup file for Vitest
import { vi } from 'vitest';

// Mock browser APIs
global.URL = {
  createObjectURL: vi.fn(() => 'mock-url'),
  revokeObjectURL: vi.fn(),
};

global.FileReader = vi.fn(() => ({
  readAsDataURL: vi.fn(),
  readAsArrayBuffer: vi.fn(),
  onload: null,
  onerror: null,
  result: null,
}));

// Mock Intersection Observer for lazy loading
global.IntersectionObserver = vi.fn(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Configure Canvas API for thumbnail generation using node-canvas
import { Canvas } from 'canvas';

// Override HTMLCanvasElement methods to use node-canvas
const originalCreateElement = document.createElement;
document.createElement = function (tagName) {
  if (tagName === 'canvas') {
    const nodeCanvas = new Canvas(300, 150);
    const originalGetContext = nodeCanvas.getContext.bind(nodeCanvas);
    const originalToDataURL = nodeCanvas.toDataURL.bind(nodeCanvas);

    // Create a wrapper that looks like HTMLCanvasElement
    const canvas = {
      width: 300,
      height: 150,
      getContext: function (type) {
        if (type === '2d') {
          return originalGetContext('2d');
        }
        return null;
      },
      toDataURL: function (type, quality) {
        return originalToDataURL(type, quality);
      },
    };

    return canvas;
  }
  return originalCreateElement.call(this, tagName);
};

// Mock Image constructor
global.Image = vi.fn(() => ({
  onload: null,
  onerror: null,
  src: '',
  width: 100,
  height: 100,
}));
