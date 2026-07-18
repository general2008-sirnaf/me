// ============================================
// MAIN APPLICATION
// ============================================

class App {
  constructor() {
    this.initialized = false;
  }
  
  /**
   * Initialize the application
   */
  async init() {
    if (this.initialized) return;
    
    try {
      // Wait for Firebase to be ready
      await this.waitForFirebase();
      
      // Load store configuration
      await this.loadStoreConfig();
      
      // Initialize store
      await store.init();
      
      // Initialize cart UI
      cart.updateUI();
      
      // Setup global event listeners
      this.setupEventListeners();
      
      this.initialized = true;
      console.log('App initialized successfully');
    } catch (error) {
      console.error('Failed to initialize app:', error);
      // Continue with demo data
      await store.init();
      cart.updateUI();
    }
  }
  
  /**
   * Wait for Firebase to be initialized
   */
  waitForFirebase() {
    return new Promise((resolve) => {
      if (typeof db !== 'undefined') {
        resolve();
        return;
      }
      
      const checkInterval = setInterval(() => {
        if (typeof db !== 'undefined') {
          clearInterval(checkInterval);
          resolve();
        }
      }, 100);
      
      // Timeout after 5 seconds
      setTimeout(() => {
        clearInterval(checkInterval);
        resolve();
      }, 5000);
    });
  }
  
  /**
   * Load store configuration from Firestore
   */
  async loadStoreConfig() {
    try {
      const configRef = db.collection('stores').doc(CONFIG.storeId).collection('config').doc('branding');
      const configSnap = await configRef.get();
      
      if (configSnap.exists()) {
        const config = configSnap.data();
        this.applyStoreConfig(config);
      }
    } catch (error) {
      console.error('Error loading store config:', error);
    }
  }
  
  /**
   * Apply store configuration
   * @param {Object} config - Store configuration
   */
  applyStoreConfig(config) {
    // Apply theme colors
    if (config.primaryColor) {
      document.documentElement.style.setProperty('--color-primary', config.primaryColor);
      document.documentElement.style.setProperty('--color-primary-500', config.primaryColor);
    }
    
    if (config.secondaryColor) {
      document.documentElement.style.setProperty('--color-secondary', config.secondaryColor);
      document.documentElement.style.setProperty('--color-secondary-500', config.secondaryColor);
    }
    
    // Apply store name
    if (config.storeName) {
      document.getElementById('store-name').textContent = config.storeName;
      document.getElementById('page-title').textContent = config.storeName;
      document.title = config.storeName;
    }
    
    // Apply logo
    if (config.logoUrl) {
      document.getElementById('store-logo').src = config.logoUrl;
    }
    
    // Apply hero section
    if (config.heroTitle) {
      document.getElementById('hero-title').textContent = config.heroTitle;
    }
    
    if (config.heroSubtitle) {
      document.getElementById('hero-subtitle').textContent = config.heroSubtitle;
    }
    
    // Apply fonts
    if (config.headingFont) {
      document.documentElement.style.setProperty('--font-heading', config.headingFont);
    }
    
    if (config.bodyFont) {
      document.documentElement.style.setProperty('--font-body', config.bodyFont);
    }
  }
  
  /**
   * Setup global event listeners
   */
  setupEventListeners() {
    // Search input
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', utils.debounce((e) => {
        store.search(e.target.value);
      }, 300));
    }
    
    // Mobile menu toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    if (mobileMenuBtn && mobileMenu) {
      mobileMenuBtn.addEventListener('click', () => {
        mobileMenu.classList.toggle('hidden');
      });
    }
    
    // Scroll to top button
    this.setupScrollToTop();
    
    // Handle URL parameters
    this.handleUrlParams();
  }
  
  /**
   * Setup scroll to top button
   */
  setupScrollToTop() {
    const scrollToTopBtn = document.getElementById('scroll-to-top');
    if (!scrollToTopBtn) return;
    
    window.addEventListener('scroll', () => {
      if (window.pageYOffset > 300) {
        scrollToTopBtn.classList.remove('hidden');
        scrollToTopBtn.classList.add('flex');
      } else {
        scrollToTopBtn.classList.add('hidden');
        scrollToTopBtn.classList.remove('flex');
      }
    });
    
    scrollToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
  
  /**
   * Handle URL parameters
   */
  handleUrlParams() {
    const category = utils.getUrlParam('category');
    if (category) {
      store.filterByCategory(category);
    }
    
    const search = utils.getUrlParam('search');
    if (search) {
      const searchInput = document.getElementById('search-input');
      if (searchInput) {
        searchInput.value = search;
      }
      store.search(search);
    }
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();
});

// Export app globally
window.app = new App();