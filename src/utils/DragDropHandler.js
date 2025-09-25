/**
 * DragDropHandler Utility
 * Handles drag and drop operations for photo reordering
 */
export class DragDropHandler {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      draggableSelector: '.photo-tile-draggable',
      dropZoneSelector: '.photo-tile, .drop-zone',
      dragHandleSelector: '.photo-tile-drag-handle',
      onDragStart: null,
      onDragEnd: null,
      onDrop: null,
      onReorder: null,
      animationDuration: 300,
      ...options,
    };

    this.draggedElement = null;
    this.dropIndicator = null;
    this.isDragging = false;
    this.dragStartPosition = null;
    this.currentDropTarget = null;

    this.initialize();
  }

  /**
   * Initialize drag and drop functionality
   */
  initialize() {
    this.createDropIndicator();
    this.attachEventListeners();
  }

  /**
   * Create drop indicator element
   */
  createDropIndicator() {
    this.dropIndicator = document.createElement('div');
    this.dropIndicator.className = 'drop-indicator';
    this.dropIndicator.style.display = 'none';
  }

  /**
   * Attach event listeners to container
   */
  attachEventListeners() {
    // Use event delegation for draggable elements
    this.container.addEventListener('dragstart', (event) => {
      if (this.isDraggableElement(event.target)) {
        this.handleDragStart(event);
      }
    });

    this.container.addEventListener('dragend', (event) => {
      if (this.isDraggableElement(event.target)) {
        this.handleDragEnd(event);
      }
    });

    this.container.addEventListener('dragover', (event) => {
      this.handleDragOver(event);
    });

    this.container.addEventListener('dragenter', (event) => {
      this.handleDragEnter(event);
    });

    this.container.addEventListener('dragleave', (event) => {
      this.handleDragLeave(event);
    });

    this.container.addEventListener('drop', (event) => {
      this.handleDrop(event);
    });

    // Prevent default drag behavior on container
    this.container.addEventListener('dragover', (event) => {
      event.preventDefault();
    });
  }

  /**
   * Check if element is draggable
   * @param {HTMLElement} element Element to check
   * @returns {boolean} True if draggable
   */
  isDraggableElement(element) {
    return (
      element.matches(this.options.draggableSelector) ||
      element.closest(this.options.draggableSelector)
    );
  }

  /**
   * Get draggable element from target
   * @param {HTMLElement} target Target element
   * @returns {HTMLElement|null} Draggable element
   */
  getDraggableElement(target) {
    return target.matches(this.options.draggableSelector)
      ? target
      : target.closest(this.options.draggableSelector);
  }

  /**
   * Handle drag start event
   * @param {DragEvent} event Drag event
   */
  handleDragStart(event) {
    this.draggedElement = this.getDraggableElement(event.target);
    this.isDragging = true;
    this.dragStartPosition = this.getElementPosition(this.draggedElement);

    // Store original data
    const photoId = this.draggedElement.dataset.photoId;
    event.dataTransfer.setData('text/plain', photoId);
    event.dataTransfer.setData(
      'application/photo-reorder',
      JSON.stringify({
        photoId: photoId,
        originalIndex: this.dragStartPosition,
      })
    );

    // Set drag effect
    event.dataTransfer.effectAllowed = 'move';

    // Add drag classes
    this.draggedElement.classList.add('dragging');
    this.container.classList.add('drag-active');

    // Show drop indicator
    this.showDropIndicator();

    // Call custom handler
    if (this.options.onDragStart) {
      this.options.onDragStart(this.draggedElement, event);
    }
  }

  /**
   * Handle drag end event
   * @param {DragEvent} event Drag event
   */
  handleDragEnd(event) {
    this.isDragging = false;

    // Remove drag classes
    if (this.draggedElement) {
      this.draggedElement.classList.remove('dragging');
    }
    this.container.classList.remove('drag-active');

    // Hide drop indicator
    this.hideDropIndicator();

    // Reset current drop target
    this.currentDropTarget = null;

    // Call custom handler
    if (this.options.onDragEnd) {
      this.options.onDragEnd(this.draggedElement, event);
    }

    // Reset dragged element
    this.draggedElement = null;
  }

  /**
   * Handle drag over event
   * @param {DragEvent} event Drag event
   */
  handleDragOver(event) {
    event.preventDefault();

    if (!this.isDragging) return;

    const dropTarget = this.getDropTarget(event.target);
    if (dropTarget && dropTarget !== this.draggedElement) {
      this.updateDropIndicator(event, dropTarget);
    }
  }

  /**
   * Handle drag enter event
   * @param {DragEvent} event Drag event
   */
  handleDragEnter(event) {
    event.preventDefault();

    const dropTarget = this.getDropTarget(event.target);
    if (dropTarget && dropTarget !== this.draggedElement) {
      dropTarget.classList.add('drag-over');
      this.currentDropTarget = dropTarget;
    }
  }

  /**
   * Handle drag leave event
   * @param {DragEvent} event Drag event
   */
  handleDragLeave(event) {
    const dropTarget = this.getDropTarget(event.target);
    if (dropTarget) {
      dropTarget.classList.remove('drag-over');
    }

    // Only clear current drop target if leaving the actual target
    if (dropTarget === this.currentDropTarget) {
      this.currentDropTarget = null;
    }
  }

  /**
   * Handle drop event
   * @param {DragEvent} event Drag event
   */
  handleDrop(event) {
    event.preventDefault();

    if (!this.isDragging || !this.draggedElement) return;

    const dropTarget = this.getDropTarget(event.target);
    if (!dropTarget || dropTarget === this.draggedElement) return;

    // Remove drag over class
    dropTarget.classList.remove('drag-over');

    // Get drop position
    const dropPosition = this.getDropPosition(event, dropTarget);
    const originalPosition = this.dragStartPosition;
    const targetPosition = this.getElementPosition(dropTarget);

    // Calculate new position
    let newPosition = targetPosition;
    if (dropPosition === 'after') {
      newPosition = targetPosition + 1;
    }

    // Adjust for removing the dragged element from its original position
    if (originalPosition < newPosition) {
      newPosition -= 1;
    }

    // Perform the reorder
    this.reorderElements(this.draggedElement, newPosition);

    // Call custom handlers
    if (this.options.onDrop) {
      this.options.onDrop(this.draggedElement, dropTarget, newPosition, event);
    }

    if (this.options.onReorder) {
      const reorderData = {
        element: this.draggedElement,
        photoId: this.draggedElement.dataset.photoId,
        fromIndex: originalPosition,
        toIndex: newPosition,
      };
      this.options.onReorder(reorderData);
    }
  }

  /**
   * Get drop target element
   * @param {HTMLElement} target Event target
   * @returns {HTMLElement|null} Drop target element
   */
  getDropTarget(target) {
    return target.matches(this.options.dropZoneSelector)
      ? target
      : target.closest(this.options.dropZoneSelector);
  }

  /**
   * Get element position in container
   * @param {HTMLElement} element Element
   * @returns {number} Position index
   */
  getElementPosition(element) {
    const siblings = Array.from(this.container.children);
    return siblings.indexOf(element);
  }

  /**
   * Determine drop position relative to target
   * @param {DragEvent} event Drag event
   * @param {HTMLElement} target Drop target
   * @returns {string} 'before' or 'after'
   */
  getDropPosition(event, target) {
    const rect = target.getBoundingClientRect();
    const midpoint = rect.top + rect.height / 2;
    return event.clientY < midpoint ? 'before' : 'after';
  }

  /**
   * Show drop indicator
   */
  showDropIndicator() {
    this.container.appendChild(this.dropIndicator);
  }

  /**
   * Hide drop indicator
   */
  hideDropIndicator() {
    if (this.dropIndicator.parentNode) {
      this.dropIndicator.parentNode.removeChild(this.dropIndicator);
    }
    this.dropIndicator.style.display = 'none';
  }

  /**
   * Update drop indicator position
   * @param {DragEvent} event Drag event
   * @param {HTMLElement} target Drop target
   */
  updateDropIndicator(event, target) {
    const rect = target.getBoundingClientRect();
    const containerRect = this.container.getBoundingClientRect();
    const position = this.getDropPosition(event, target);

    let top = rect.top - containerRect.top;
    if (position === 'after') {
      top += rect.height;
    }

    this.dropIndicator.style.display = 'block';
    this.dropIndicator.style.top = `${top}px`;
    this.dropIndicator.style.left = `${rect.left - containerRect.left}px`;
    this.dropIndicator.style.width = `${rect.width}px`;
  }

  /**
   * Reorder elements in the DOM
   * @param {HTMLElement} element Element to move
   * @param {number} newPosition New position index
   */
  reorderElements(element, newPosition) {
    const siblings = Array.from(this.container.children);
    const currentPosition = siblings.indexOf(element);

    if (currentPosition === newPosition) return;

    // Remove element from current position
    element.remove();

    // Insert at new position
    if (newPosition >= siblings.length - 1) {
      this.container.appendChild(element);
    } else {
      const referenceElement =
        siblings[newPosition + (currentPosition < newPosition ? 0 : 1)];
      this.container.insertBefore(element, referenceElement);
    }

    // Add animation class
    element.classList.add('reorder-animation');
    setTimeout(() => {
      element.classList.remove('reorder-animation');
    }, this.options.animationDuration);
  }

  /**
   * Get current element order
   * @returns {Array} Array of photo IDs in current order
   */
  getCurrentOrder() {
    const elements = this.container.querySelectorAll(
      this.options.draggableSelector
    );
    return Array.from(elements).map((el) => el.dataset.photoId);
  }

  /**
   * Set drag enabled state
   * @param {boolean} enabled Enable/disable drag
   */
  setDragEnabled(enabled) {
    const elements = this.container.querySelectorAll(
      this.options.draggableSelector
    );
    elements.forEach((element) => {
      element.draggable = enabled;
      element.classList.toggle('drag-disabled', !enabled);
    });
  }

  /**
   * Destroy the drag drop handler
   */
  destroy() {
    // Remove event listeners (they're on container, so they'll be cleaned up)
    // Remove drop indicator
    this.hideDropIndicator();

    // Clear references
    this.container = null;
    this.draggedElement = null;
    this.dropIndicator = null;
    this.currentDropTarget = null;
  }
}
