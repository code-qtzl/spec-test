/**
 * PhotoTile Component
 * Displays individual photo tiles with thumbnail and metadata
 */
export class PhotoTile {
  constructor(photo, options = {}) {
    this.photo = photo;
    this.options = {
      size: 'medium', // 'small' | 'medium' | 'large'
      draggable: true,
      selectable: false,
      showMetadata: true,
      clickHandler: null,
      ...options,
    };

    this.element = null;
    this.isSelected = false;
    this.isDragging = false;
  }

  /**
   * Render the photo tile
   * @returns {HTMLElement} Photo tile element
   */
  render() {
    if (this.element) {
      return this.element;
    }

    this.element = document.createElement('div');
    this.element.className = this.buildClassName();
    this.element.dataset.photoId = this.photo.id;

    // Add draggable attribute
    if (this.options.draggable) {
      this.element.draggable = true;
    }

    // Build tile content
    this.element.innerHTML = this.buildTileHTML();

    // Attach event listeners
    this.attachEventListeners();

    return this.element;
  }

  /**
   * Build CSS class name for the tile
   * @returns {string} CSS class string
   */
  buildClassName() {
    const classes = ['photo-tile', `photo-tile-${this.options.size}`];

    if (this.options.selectable) {
      classes.push('photo-tile-selectable');
    }

    if (this.options.draggable) {
      classes.push('photo-tile-draggable');
    }

    if (this.isSelected) {
      classes.push('photo-tile-selected');
    }

    if (this.isDragging) {
      classes.push('photo-tile-dragging');
    }

    return classes.join(' ');
  }

  /**
   * Build the HTML content for the tile
   * @returns {string} HTML string
   */
  buildTileHTML() {
    const thumbnailSrc =
      this.photo.thumbnail_data || this.generatePlaceholder();
    const altText = this.photo.file_name || 'Photo';

    let html = `
      <div class="photo-tile-image-container">
        <img 
          class="photo-tile-image" 
          src="${thumbnailSrc}" 
          alt="${altText}"
          loading="lazy"
        />
        ${this.options.selectable ? '<div class="photo-tile-selection-indicator"></div>' : ''}
        ${this.buildOverlayHTML()}
      </div>
    `;

    if (this.options.showMetadata) {
      html += this.buildMetadataHTML();
    }

    return html;
  }

  /**
   * Build overlay content (drag handle, etc.)
   * @returns {string} Overlay HTML
   */
  buildOverlayHTML() {
    let overlayHTML = '';

    if (this.options.draggable) {
      overlayHTML += '<div class="photo-tile-drag-handle">⋮⋮</div>';
    }

    return overlayHTML
      ? `<div class="photo-tile-overlay">${overlayHTML}</div>`
      : '';
  }

  /**
   * Build metadata display
   * @returns {string} Metadata HTML
   */
  buildMetadataHTML() {
    const date = this.formatDate(
      this.photo.date_taken || this.photo.date_added
    );
    const size = this.formatFileSize(this.photo.file_size);
    const dimensions = this.formatDimensions(
      this.photo.width,
      this.photo.height
    );

    return `
      <div class="photo-tile-metadata">
        <div class="photo-tile-filename">${this.photo.file_name}</div>
        <div class="photo-tile-details">
          <span class="photo-tile-date">${date}</span>
          ${dimensions ? `<span class="photo-tile-dimensions">${dimensions}</span>` : ''}
          <span class="photo-tile-size">${size}</span>
        </div>
      </div>
    `;
  }

  /**
   * Attach event listeners to the tile
   */
  attachEventListeners() {
    if (!this.element) return;

    // Click handler
    this.element.addEventListener('click', (event) => {
      if (this.options.clickHandler) {
        this.options.clickHandler(this.photo, event);
      }

      if (this.options.selectable) {
        this.toggleSelection();
      }
    });

    // Drag events
    if (this.options.draggable) {
      this.element.addEventListener('dragstart', (event) => {
        this.handleDragStart(event);
      });

      this.element.addEventListener('dragend', (event) => {
        this.handleDragEnd(event);
      });
    }

    // Image load error handler
    const img = this.element.querySelector('.photo-tile-image');
    img.addEventListener('error', () => {
      img.src = this.generatePlaceholder();
    });

    // Hover effects
    this.element.addEventListener('mouseenter', () => {
      this.element.classList.add('photo-tile-hover');
    });

    this.element.addEventListener('mouseleave', () => {
      this.element.classList.remove('photo-tile-hover');
    });
  }

  /**
   * Handle drag start event
   * @param {DragEvent} event Drag event
   */
  handleDragStart(event) {
    this.isDragging = true;
    this.element.classList.add('photo-tile-dragging');

    // Set drag data
    event.dataTransfer.setData('text/plain', this.photo.id.toString());
    event.dataTransfer.setData(
      'application/photo-tile',
      JSON.stringify({
        photoId: this.photo.id,
        fileName: this.photo.file_name,
      })
    );

    // Set drag effect
    event.dataTransfer.effectAllowed = 'move';

    // Create drag image
    const dragImage = this.createDragImage();
    event.dataTransfer.setDragImage(dragImage, 50, 50);
  }

  /**
   * Handle drag end event
   * @param {DragEvent} _event Drag event
   */
  handleDragEnd(_event) {
    this.isDragging = false;
    this.element.classList.remove('photo-tile-dragging');
  }

  /**
   * Create custom drag image
   * @returns {HTMLElement} Drag image element
   */
  createDragImage() {
    const dragImage = this.element.cloneNode(true);
    dragImage.style.transform = 'rotate(-5deg)';
    dragImage.style.opacity = '0.8';
    dragImage.style.position = 'absolute';
    dragImage.style.top = '-1000px';
    dragImage.style.zIndex = '1000';

    document.body.appendChild(dragImage);

    // Remove after a short delay
    setTimeout(() => {
      if (dragImage.parentNode) {
        dragImage.parentNode.removeChild(dragImage);
      }
    }, 100);

    return dragImage;
  }

  /**
   * Toggle selection state
   */
  toggleSelection() {
    this.isSelected = !this.isSelected;
    this.element.classList.toggle('photo-tile-selected', this.isSelected);
  }

  /**
   * Set selection state
   * @param {boolean} selected Selection state
   */
  setSelected(selected) {
    this.isSelected = selected;
    this.element.classList.toggle('photo-tile-selected', this.isSelected);
  }

  /**
   * Update photo data
   * @param {Object} newPhoto Updated photo data
   */
  updatePhoto(newPhoto) {
    this.photo = { ...this.photo, ...newPhoto };

    if (this.element) {
      // Re-render the tile
      const parent = this.element.parentNode;
      const nextSibling = this.element.nextSibling;

      this.element.remove();
      this.element = null;

      const newElement = this.render();

      if (nextSibling) {
        parent.insertBefore(newElement, nextSibling);
      } else {
        parent.appendChild(newElement);
      }
    }
  }

  /**
   * Generate placeholder image for missing thumbnails
   * @returns {string} Data URL for placeholder image
   */
  generatePlaceholder() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 200;
    canvas.height = 200;

    // Gray background
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, 200, 200);

    // Photo icon
    ctx.fillStyle = '#ccc';
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('📷', 100, 100);

    return canvas.toDataURL();
  }

  /**
   * Format date for display
   * @param {string} dateString ISO date string
   * @returns {string} Formatted date
   */
  formatDate(dateString) {
    if (!dateString) return 'Unknown';

    try {
      const date = new Date(dateString);
      return date.toLocaleDateString();
    } catch (error) {
      return 'Unknown';
    }
  }

  /**
   * Format file size for display
   * @param {number} bytes File size in bytes
   * @returns {string} Formatted file size
   */
  formatFileSize(bytes) {
    if (!bytes) return '';

    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(1)} ${units[unitIndex]}`;
  }

  /**
   * Format dimensions for display
   * @param {number} width Image width
   * @param {number} height Image height
   * @returns {string} Formatted dimensions
   */
  formatDimensions(width, height) {
    if (!width || !height) return '';
    return `${width}×${height}`;
  }

  /**
   * Remove the tile from DOM
   */
  destroy() {
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
  }

  /**
   * Get the photo data
   * @returns {Object} Photo data
   */
  getPhoto() {
    return this.photo;
  }

  /**
   * Get selection state
   * @returns {boolean} Selection state
   */
  getSelected() {
    return this.isSelected;
  }
}
