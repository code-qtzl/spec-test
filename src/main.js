/**
 * Main application entry point
 * Initializes the Photo Album Organizer application
 */

import { App } from './App.js';

/**
 * Initialize the application when DOM is ready
 */
async function initializeApp() {
  try {
    console.log('Initializing Photo Album Organizer...');

    // Create and initialize the main application
    const app = new App();
    await app.initialize();

    console.log('Photo Album Organizer initialized successfully');
  } catch (error) {
    console.error('Failed to initialize application:', error);

    // Show error message to user
    const appContainer = document.getElementById('app');
    if (appContainer) {
      appContainer.innerHTML = `
        <div class="error-container">
          <div class="error-icon">⚠️</div>
          <h1>Application Error</h1>
          <p>Sorry, there was an error starting the Photo Album Organizer.</p>
          <details>
            <summary>Error Details</summary>
            <pre>${error.message}</pre>
          </details>
          <button onclick="location.reload()" class="retry-button">
            Try Again
          </button>
        </div>
      `;
    }
  }
}

// Wait for DOM to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);

  // Show a user-friendly error message
  const notification = document.createElement('div');
  notification.className = 'error-notification';
  notification.innerHTML = `
    <span class="error-icon">⚠️</span>
    <span class="error-message">Something went wrong. Please try refreshing the page.</span>
    <button onclick="this.parentElement.remove()" class="close-button">×</button>
  `;

  document.body.appendChild(notification);

  // Auto-remove after 10 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.parentElement.removeChild(notification);
    }
  }, 10000);
});

// Handle global errors
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error);

  // Only show error UI if it's a critical error during initialization
  if (event.filename && event.filename.includes('main.js')) {
    const appContainer = document.getElementById('app');
    if (appContainer && !appContainer.querySelector('.error-container')) {
      appContainer.innerHTML = `
        <div class="error-container">
          <div class="error-icon">💥</div>
          <h1>Critical Error</h1>
          <p>A critical error occurred while loading the application.</p>
          <button onclick="location.reload()" class="retry-button">
            Reload Page
          </button>
        </div>
      `;
    }
  }
});
