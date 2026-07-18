// ============================================
// PERFORMANCE UTILITIES
// ============================================

const performance = {
  /**
   * Lazy load images
   * Adds intersection observer to load images on scroll
   */
  initLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    
    if ('IntersectionObserver' in window) {
      const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const img = entry.target;
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
            img.classList.add('loaded');
            imageObserver.unobserve(img);
          }
        });
      }, { rootMargin: '50px' });
      
      images.forEach(img => imageObserver.observe(img));
    } else {
      // Fallback for older browsers
      images.forEach(img => {
        img.src = img.dataset.src;
        img.removeAttribute('data-src');
      });
    }
  },

  /**
   * Debounce function calls
   * @param {Function} func - Function to debounce
   * @param {number} wait - Wait time in ms
   * @returns {Function} Debounced function
   */
  debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), wait);
    };
  },

  /**
   * Throttle function calls
   * @param {Function} func - Function to throttle
   * @param {number} limit - Time limit in ms
   * @returns {Function} Throttled function
   */
  throttle(func, limit = 100) {
    let inThrottle;
    return function executedFunction(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  },

  /**
   * Cache API responses
   * @param {string} key - Cache key
   * @param {Function} fetchFn - Fetch function
   * @param {number} ttl - Time to live in ms
   * @returns {Promise<any>} Cached or fresh data
   */
  async cache(key, fetchFn, ttl = 5 * 60 * 1000) {
    const cached = localStorage.getItem(`cache_${key}`);
    
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < ttl) {
        return data;
      }
    }
    
    const data = await fetchFn();
    localStorage.setItem(`cache_${key}`, JSON.stringify({
      data,
      timestamp: Date.now()
    }));
    
    return data;
  },

  /**
   * Clear expired cache entries
   */
  clearExpiredCache() {
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith('cache_')) {
        try {
          const { timestamp } = JSON.parse(localStorage.getItem(key));
          if (Date.now() - timestamp > 24 * 60 * 60 * 1000) {
            localStorage.removeItem(key);
          }
        } catch (e) {
          localStorage.removeItem(key);
        }
      }
    });
  },

  /**
   * Preload critical resources
   * @param {Array<string>} urls - URLs to preload
   */
  preload(urls) {
    urls.forEach(url => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.href = url;
      link.as = url.endsWith('.css') ? 'style' : 'script';
      document.head.appendChild(link);
    });
  },

  /**
   * Add loading skeleton to element
   * @param {string} elementId - Element ID
   * @param {string} type - Skeleton type: 'card', 'text', 'image'
   */
  addSkeleton(elementId, type = 'card') {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    const skeletons = {
      card: `
        <div class="animate-pulse">
          <div class="bg-gray-200 rounded-lg h-48 mb-4"></div>
          <div class="bg-gray-200 rounded h-4 w-3/4 mb-2"></div>
          <div class="bg-gray-200 rounded h-4 w-1/2"></div>
        </div>
      `,
      text: `
        <div class="animate-pulse space-y-2">
          <div class="bg-gray-200 rounded h-4 w-full"></div>
          <div class="bg-gray-200 rounded h-4 w-5/6"></div>
          <div class="bg-gray-200 rounded h-4 w-4/6"></div>
        </div>
      `,
      list: `
        <div class="animate-pulse space-y-4">
          ${Array(5).fill(`
            <div class="flex items-center gap-4">
              <div class="bg-gray-200 rounded-lg w-12 h-12"></div>
              <div class="flex-1">
                <div class="bg-gray-200 rounded h-4 w-1/3 mb-2"></div>
                <div class="bg-gray-200 rounded h-3 w-1/2"></div>
              </div>
            </div>
          `).join('')}
        </div>
      `
    };
    
    element.innerHTML = skeletons[type] || skeletons.card;
  },

  /**
   * Remove loading skeleton
   * @param {string} elementId - Element ID
   */
  removeSkeleton(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
      element.querySelectorAll('.animate-pulse').forEach(el => el.remove());
    }
  },

  /**
   * Optimize image URL (Cloudinary)
   * @param {string} url - Original image URL
   * @param {Object} options - Optimization options
   * @returns {string} Optimized URL
   */
  optimizeImageUrl(url, options = {}) {
    const { width = 800, quality = 'auto', format = 'auto' } = options;
    
    // Check if it's a Cloudinary URL
    if (url.includes('cloudinary.com')) {
      return url.replace('/upload/', `/upload/w_${width},q_${quality},f_${format}/`);
    }
    
    return url;
  },

  /**
   * Measure performance metrics
   * @returns {Object} Performance metrics
   */
  getMetrics() {
    if (!window.performance) return {};
    
    const navigation = performance.getEntriesByType('navigation')[0];
    const paint = performance.getEntriesByType('paint');
    
    return {
      domContentLoaded: navigation?.domContentLoadedEventEnd || 0,
      loadComplete: navigation?.loadEventEnd || 0,
      firstPaint: paint.find(p => p.name === 'first-paint')?.startTime || 0,
      firstContentfulPaint: paint.find(p => p.name === 'first-contentful-paint')?.startTime || 0
    };
  }
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  performance.initLazyLoading();
  performance.clearExpiredCache();
});

window.perfUtils = performance;