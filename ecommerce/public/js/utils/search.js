// ============================================
// SEARCH OVERLAY COMPONENT
// Full-screen search with filters
// ============================================

class SearchOverlay {
  constructor() {
    this.isOpen = false;
    this.searchQuery = '';
    this.results = [];
    this.allProducts = [];
    this.selectedCategory = '';
    this.priceRange = { min: 0, max: Infinity };
    this.sortBy = 'relevance';
    this.debounceTimer = null;
  }

  /**
   * Initialize search overlay
   */
  async init() {
    await this.loadProducts();
    this.render();
    this.bindEvents();
  }

  /**
   * Load all products for searching
   */
  async loadProducts() {
    try {
      const snapshot = await db.collection('stores').doc(CONFIG.storeId).collection('products')
        .where('status', '==', 'active').get();
      this.allProducts = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (e) {
      this.allProducts = this.getDemoProducts();
    }
  }

  /**
   * Render search overlay HTML
   */
  render() {
    const overlay = document.createElement('div');
    overlay.id = 'search-overlay';
    overlay.className = 'fixed inset-0 z-50 hidden';
    overlay.innerHTML = `
      <div class="absolute inset-0 bg-black bg-opacity-50" onclick="searchOverlay.close()"></div>
      <div class="absolute inset-x-0 top-0 bg-white shadow-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <!-- Search Header -->
        <div class="p-4 border-b">
          <div class="max-w-4xl mx-auto flex items-center gap-4">
            <div class="flex-1 relative">
              <svg class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
              </svg>
              <input type="text" 
                     id="search-overlay-input"
                     placeholder="Search products..." 
                     class="w-full pl-12 pr-4 py-4 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
                     autocomplete="off">
              <button onclick="searchOverlay.clearSearch()" class="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            </div>
            <button onclick="searchOverlay.close()" class="text-gray-600 hover:text-gray-900 font-medium">
              Close
            </button>
          </div>
        </div>
        
        <!-- Filters -->
        <div class="p-4 border-b bg-gray-50">
          <div class="max-w-4xl mx-auto flex flex-wrap gap-4">
            <!-- Category Filter -->
            <select id="search-category" onchange="searchOverlay.filterByCategory(this.value)"
                    class="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary text-sm">
              <option value="">All Categories</option>
              <option value="clothing">Clothing</option>
              <option value="electronics">Electronics</option>
              <option value="accessories">Accessories</option>
              <option value="footwear">Footwear</option>
            </select>
            
            <!-- Price Filter -->
            <div class="flex items-center gap-2">
              <input type="number" placeholder="Min" id="price-min"
                     class="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary">
              <span class="text-gray-500">-</span>
              <input type="number" placeholder="Max" id="price-max"
                     class="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary">
              <button onclick="searchOverlay.applyPriceFilter()" class="px-3 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary-600">
                Apply
              </button>
            </div>
            
            <!-- Sort -->
            <select id="search-sort" onchange="searchOverlay.sortResults(this.value)"
                    class="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary text-sm ml-auto">
              <option value="relevance">Relevance</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="newest">Newest</option>
              <option value="name">Name A-Z</option>
            </select>
          </div>
        </div>
        
        <!-- Results -->
        <div class="flex-1 overflow-y-auto">
          <div id="search-results" class="max-w-4xl mx-auto p-4">
            <!-- Results loaded dynamically -->
          </div>
        </div>
        
        <!-- Quick Links -->
        <div class="p-4 border-t bg-gray-50">
          <div class="max-w-4xl mx-auto">
            <p class="text-sm text-gray-500 mb-2">Popular searches:</p>
            <div class="flex flex-wrap gap-2">
              <button onclick="searchOverlay.quickSearch('t-shirt')" class="px-3 py-1 bg-white border border-gray-200 rounded-full text-sm hover:border-primary">T-Shirt</button>
              <button onclick="searchOverlay.quickSearch('headphones')" class="px-3 py-1 bg-white border border-gray-200 rounded-full text-sm hover:border-primary">Headphones</button>
              <button onclick="searchOverlay.quickSearch('bag')" class="px-3 py-1 bg-white border border-gray-200 rounded-full text-sm hover:border-primary">Bag</button>
              <button onclick="searchOverlay.quickSearch('shoes')" class="px-3 py-1 bg-white border border-gray-200 rounded-full text-sm hover:border-primary">Shoes</button>
            </div>
          </div>
        </div>
      </div>
    `;
    
    document.body.appendChild(overlay);
  }

  /**
   * Bind keyboard events
   */
  bindEvents() {
    // Open on Ctrl+K or Cmd+K
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        this.open();
      }
      if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    });
  }

  /**
   * Open search overlay
   */
  open() {
    const overlay = document.getElementById('search-overlay');
    overlay.classList.remove('hidden');
    this.isOpen = true;
    document.body.style.overflow = 'hidden';
    
    setTimeout(() => {
      document.getElementById('search-overlay-input').focus();
    }, 100);
    
    this.showPopularProducts();
  }

  /**
   * Close search overlay
   */
  close() {
    const overlay = document.getElementById('search-overlay');
    overlay.classList.add('hidden');
    this.isOpen = false;
    document.body.style.overflow = '';
    this.clearSearch();
  }

  /**
   * Handle search input
   * @param {string} query - Search query
   */
  search(query) {
    this.searchQuery = query.toLowerCase().trim();
    
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      if (!this.searchQuery) {
        this.showPopularProducts();
        return;
      }
      
      this.results = this.allProducts.filter(product => {
        const matchesQuery = 
          product.name.toLowerCase().includes(this.searchQuery) ||
          product.description?.toLowerCase().includes(this.searchQuery) ||
          product.tags?.some(tag => tag.toLowerCase().includes(this.searchQuery));
        
        const matchesCategory = !this.selectedCategory || 
          product.category === this.selectedCategory;
        
        const matchesPrice = 
          (product.price >= this.priceRange.min) &&
          (this.priceRange.max === Infinity || product.price <= this.priceRange.max);
        
        return matchesQuery && matchesCategory && matchesPrice;
      });
      
      this.sortResults(this.sortBy);
      this.renderResults();
    }, 200);
  }

  /**
   * Filter by category
   * @param {string} category - Category filter
   */
  filterByCategory(category) {
    this.selectedCategory = category;
    this.search(this.searchQuery);
  }

  /**
   * Apply price filter
   */
  applyPriceFilter() {
    const min = parseFloat(document.getElementById('price-min').value) || 0;
    const max = parseFloat(document.getElementById('price-max').value) || Infinity;
    this.priceRange = { min, max };
    this.search(this.searchQuery);
  }

  /**
   * Sort results
   * @param {string} sortBy - Sort option
   */
  sortResults(sortBy) {
    this.sortBy = sortBy;
    
    switch (sortBy) {
      case 'price-low':
        this.results.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        this.results.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        this.results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case 'name':
        this.results.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default: // relevance - keep original order
        break;
    }
    
    this.renderResults();
  }

  /**
   * Quick search with predefined query
   * @param {string} query - Search query
   */
  quickSearch(query) {
    document.getElementById('search-overlay-input').value = query;
    this.search(query);
  }

  /**
   * Clear search
   */
  clearSearch() {
    document.getElementById('search-overlay-input').value = '';
    this.searchQuery = '';
    this.results = [];
    this.selectedCategory = '';
    this.priceRange = { min: 0, max: Infinity };
    document.getElementById('search-category').value = '';
    document.getElementById('price-min').value = '';
    document.getElementById('price-max').value = '';
    this.showPopularProducts();
  }

  /**
   * Show popular/default products
   */
  showPopularProducts() {
    const container = document.getElementById('search-results');
    const popular = this.allProducts.filter(p => p.featured || p.isNew).slice(0, 8);
    
    if (popular.length === 0) {
      container.innerHTML = `
        <div class="text-center py-8">
          <p class="text-gray-500">Start typing to search products</p>
        </div>
      `;
      return;
    }
    
    container.innerHTML = `
      <h3 class="text-sm font-medium text-gray-500 mb-4">Featured Products</h3>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        ${popular.map(product => this.renderProductCard(product)).join('')}
      </div>
    `;
  }

  /**
   * Render search results
   */
  renderResults() {
    const container = document.getElementById('search-results');
    
    if (this.results.length === 0) {
      container.innerHTML = `
        <div class="text-center py-12">
          <svg class="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          <p class="text-gray-600 mb-2">No products found for "${this.searchQuery}"</p>
          <p class="text-sm text-gray-500">Try different keywords or browse categories</p>
        </div>
      `;
      return;
    }
    
    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <p class="text-sm text-gray-500">${this.results.length} product(s) found</p>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        ${this.results.map(product => this.renderProductCard(product)).join('')}
      </div>
    `;
  }

  /**
   * Render product card
   * @param {Object} product - Product
   * @returns {string} HTML string
   */
  renderProductCard(product) {
    const imageUrl = product.images?.[0] || '/assets/images/placeholder.svg';
    
    return `
      <a href="/product.html?id=${product.id}" 
         class="bg-white rounded-xl overflow-hidden hover:shadow-lg transition-shadow"
         onclick="searchOverlay.close()">
        <div class="aspect-square overflow-hidden">
          <img src="${imageUrl}" alt="${product.name}" 
               class="w-full h-full object-cover hover:scale-105 transition-transform"
               loading="lazy">
        </div>
        <div class="p-3">
          <h4 class="font-medium text-sm text-gray-900 line-clamp-1">${product.name}</h4>
          <div class="flex items-center gap-2 mt-1">
            <span class="font-bold text-primary">$${product.price.toFixed(2)}</span>
            ${product.originalPrice ? `<span class="text-xs text-gray-400 line-through">$${product.originalPrice.toFixed(2)}</span>` : ''}
          </div>
        </div>
      </a>
    `;
  }

  /**
   * Get demo products
   */
  getDemoProducts() {
    return [
      { id: '1', name: 'Classic White T-Shirt', description: 'Comfortable cotton', price: 29.99, category: 'clothing', images: [], featured: true },
      { id: '2', name: 'Wireless Headphones', description: 'High quality sound', price: 149.99, category: 'electronics', images: [], isNew: true },
      { id: '3', name: 'Leather Bag', description: 'Genuine leather', price: 89.99, category: 'accessories', images: [] },
      { id: '4', name: 'Running Shoes', description: 'Lightweight comfort', price: 129.99, category: 'footwear', images: [], featured: true },
    ];
  }
}

// Create global instance
const searchOverlay = new SearchOverlay();

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  searchOverlay.init();
  
  // Add search trigger to header search inputs
  document.querySelectorAll('#search-input').forEach(input => {
    input.addEventListener('focus', (e) => {
      e.target.blur();
      searchOverlay.open();
    });
  });
});

// Export globally
window.searchOverlay = searchOverlay;