// Glass effect utilities for interactive glassmorphism
// This implements similar effects to the SVG example with dynamic lighting and movement

export class GlassEffectManager {
  constructor() {
    this.elements = [];
    this.mouseX = 0;
    this.mouseY = 0;
    this.init();
  }

  init() {
    // Add mouse move listener for interactive effects
    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', this.handleMouseMove.bind(this));
      window.addEventListener('resize', this.handleResize.bind(this));
      
      // Initialize existing interactive glass elements
      this.initInteractiveElements();
      
      // Set up mutation observer to handle dynamically added elements
      this.setupMutationObserver();
    }
  }

  handleMouseMove(e) {
    this.mouseX = e.clientX;
    this.mouseY = e.clientY;
    this.updateGlassEffects();
  }

  handleResize() {
    this.initInteractiveElements();
  }

  initInteractiveElements() {
    if (typeof document !== 'undefined') {
      const interactiveElements = document.querySelectorAll('.interactive-glass');
      interactiveElements.forEach(el => {
        if (!this.elements.includes(el)) {
          this.elements.push(el);
          this.setupElementEffects(el);
        }
      });
    }
  }

  setupMutationObserver() {
    if (typeof window !== 'undefined' && typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === 1) { // Element node
              if (node.classList && node.classList.contains('interactive-glass')) {
                if (!this.elements.includes(node)) {
                  this.elements.push(node);
                  this.setupElementEffects(node);
                }
              }
              // Check for children with interactive-glass class
              if (node.querySelectorAll) {
                const childElements = node.querySelectorAll('.interactive-glass');
                childElements.forEach(el => {
                  if (!this.elements.includes(el)) {
                    this.elements.push(el);
                    this.setupElementEffects(el);
                  }
                });
              }
            }
          });
        });
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    }
  }

  setupElementEffects(element) {
    // Set initial transform origin
    element.style.transformOrigin = 'center center';
  }

  updateGlassEffects() {
    if (typeof window === 'undefined' || this.elements.length === 0) return;

    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    
    // Calculate mouse position as percentage
    const mouseXPercent = this.mouseX / windowWidth;
    const mouseYPercent = this.mouseY / windowHeight;
    
    // Calculate distance from center (0-1)
    const distFromCenter = 1 - Math.abs((this.mouseX - windowWidth/2) / windowWidth * 2);
    
    this.elements.forEach(element => {
      if (!element.isConnected) {
        // Remove disconnected elements
        this.elements = this.elements.filter(el => el !== element);
        return;
      }
      
      // Get element position relative to viewport
      const rect = element.getBoundingClientRect();
      const elementCenterX = rect.left + rect.width / 2;
      const elementCenterY = rect.top + rect.height / 2;
      
      // Calculate offset from mouse to element center
      const offsetX = (this.mouseX - elementCenterX) / windowWidth;
      const offsetY = (this.mouseY - elementCenterY) / windowHeight;
      
      // Apply rotation based on mouse position
      const rotationX = -5 + 10 * mouseYPercent;
      const rotationY = -5 + 10 * mouseXPercent;
      
      // Apply skew based on mouse position
      const skewX = 2 - 4 * mouseXPercent;
      const skewY = 1 - 2 * mouseYPercent;
      
      // Apply scale based on distance from center
      const scale = 0.98 + 0.04 * distFromCenter;
      
      // Update gradient position
      const gradientX = 50 + 20 * offsetX;
      const gradientY = 50 + 20 * offsetY;
      
      // Apply transforms
      element.style.transform = `perspective(1000px) rotateX(${rotationX}deg) rotateY(${rotationY}deg) skew(${skewX}deg, ${skewY}deg) scale(${scale})`;
      
      // Update gradient position for before pseudo-element
      const beforeElement = element.querySelector(':before') || element;
      if (beforeElement) {
        beforeElement.style.backgroundPosition = `${gradientX}% ${gradientY}%`;
      }
      
      // Update noise opacity
      const afterElement = element.querySelector(':after') || element;
      if (afterElement) {
        afterElement.style.opacity = (0.3 + 0.4 * distFromCenter).toString();
      }
    });
  }

  // Cleanup method
  destroy() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('mousemove', this.handleMouseMove);
      window.removeEventListener('resize', this.handleResize);
    }
    this.elements = [];
  }
}

// Initialize glass effect manager
let glassEffectManager = null;

export function initGlassEffects() {
  if (typeof window !== 'undefined' && !glassEffectManager) {
    glassEffectManager = new GlassEffectManager();
  }
  return glassEffectManager;
}

export function destroyGlassEffects() {
  if (glassEffectManager) {
    glassEffectManager.destroy();
    glassEffectManager = null;
  }
}

// Auto-initialize in browser environment
if (typeof window !== 'undefined') {
  // Use a small delay to ensure DOM is ready
  setTimeout(() => {
    initGlassEffects();
  }, 100);
}