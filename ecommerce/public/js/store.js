// ============================================
// STORE - Product Listing & Filtering
// ============================================

class Store {
  constructor() {
    this.products = [];
    this.categories = [];
    this.filteredProducts = [];
    this.currentCategory = null;
    this.searchQuery = '';
    this.sortBy = 'newest';
    this.loading = true;
  }
  
  /**
   * Initialize store
   */
  async init() {
    this.showLoading(true);
    
    try {
      await Promise.all([
        this.loadProducts(),
        this.loadCategories()
      ]);
      
      this.renderProducts();
      this.renderCategories();
      this.setupSearch();
      this.setupFilters();
    } catch (error) {
      console.error('Failed to initialize store:', error);
      utils.showToast('Failed to load store data', 'error');
    } finally {
      this.showLoading(false);
    }
  }
  
  /**
   * Load products from Firestore
   */
  async loadProducts() {
    try {
      const productsRef = db.collection('stores').doc(CONFIG.storeId).collection('products');
      const snapshot = await productsRef.where('status', '==', 'active').get();
      
      this.products = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      this.filteredProducts = [...this.products];
    } catch (error) {
      console.error('Error loading products:', error);
      // Use demo data if Firestore not configured
      this.products = this.getDemoProducts();
      this.filteredProducts = [...this.products];
    }
  }
  
  /**
   * Load categories from Firestore
   */
  async loadCategories() {
    try {
      const categoriesRef = db.collection('stores').doc(CONFIG.storeId).collection('categories');
      const snapshot = await categoriesRef.orderBy('order', 'asc').get();
      
      this.categories = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      console.error('Error loading categories:', error);
      // Use demo categories
      this.categories = this.getDemoCategories();
    }
  }
  
  /**
   * Filter products by category
   * @param {string|null} categoryId - Category ID or null for all
   */
  filterByCategory(categoryId) {
    this.currentCategory = categoryId;
    
    if (!categoryId) {
      this.filteredProducts = [...this.products];
    } else {
      this.filteredProducts = this.products.filter(
        product => product.categoryId === categoryId
      );
    }
    
    this.applyFilters();
    this.renderProducts();
  }
  
  /**
   * Search products
   * @param {string} query - Search query
   */
  search(query) {
    this.searchQuery = query.toLowerCase().trim();
    
    if (!this.searchQuery) {
      this.filteredProducts = [...this.products];
    } else {
      this.filteredProducts = this.products.filter(product => 
        product.name.toLowerCase().includes(this.searchQuery) ||
        product.description?.toLowerCase().includes(this.searchQuery) ||
        product.tags?.some(tag => tag.toLowerCase().includes(this.searchQuery))
      );
    }
    
    this.applyFilters();
    this.renderProducts();
  }
  
  /**
   * Sort products
   * @param {string} sortBy - Sort option
   */
  sort(sortBy) {
    this.sortBy = sortBy;
    this.applyFilters();
    this.renderProducts();
  }
  
  /**
   * Apply all filters and sorting
   */
  applyFilters() {
    // Sorting
    switch (this.sortBy) {
      case 'price-low':
        this.filteredProducts.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        this.filteredProducts.sort((a, b) => b.price - a.price);
        break;
      case 'name':
        this.filteredProducts.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'newest':
      default:
        this.filteredProducts.sort((a, b) => 
          new Date(b.createdAt) - new Date(a.createdAt)
        );
        break;
    }
  }
  
  /**
   * Setup search input
   */
  setupSearch() {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      const debouncedSearch = utils.debounce((e) => {
        this.search(e.target.value);
      }, 300);
      
      searchInput.addEventListener('input', debouncedSearch);
    }
  }
  
  /**
   * Setup filter dropdowns
   */
  setupFilters() {
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        this.sort(e.target.value);
      });
    }
  }
  
  /**
   * Render products grid
   */
  renderProducts() {
    const grid = document.getElementById('product-grid');
    if (!grid) return;
    
    if (this.filteredProducts.length === 0) {
      grid.innerHTML = this.renderEmptyState();
      return;
    }
    
    grid.innerHTML = this.filteredProducts.map(product => 
      this.renderProductCard(product)
    ).join('');
  }
  
  /**
   * Render single product card
   * @param {Object} product - Product object
   * @returns {string} HTML string
   */
  renderProductCard(product) {
    const imageUrl = product.images?.[0] || '/assets/images/placeholder.svg';
    const hasDiscount = product.originalPrice && product.originalPrice > product.price;
    const discountPercent = hasDiscount 
      ? Math.round((1 - product.price / product.originalPrice) * 100) 
      : 0;
    
    return `
      <div class="product-card group" data-product-id="${product.id}">
        <div class="product-image">
          <a href="/product.html?id=${product.id}">
            <img src="${imageUrl}" 
                 alt="${utils.sanitizeHTML(product.name)}" 
                 class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                 loading="lazy">
          </a>
          
          ${hasDiscount ? `
            <span class="product-badge badge badge-danger">-${discountPercent}%</span>
          ` : ''}
          
          ${product.isNew ? `
            <span class="product-badge badge badge-info" style="left: auto; right: 0.5rem;">New</span>
          ` : ''}
          
          <div class="product-overlay">
            <div class="product-actions">
              <button onclick="quickView('${product.id}')" 
                      class="p-3 bg-white rounded-full shadow-lg hover:bg-gray-100 transition-colors"
                      title="Quick View">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                </svg>
              </button>
              <button onclick="addToCartFromCard('${product.id}')" 
                      class="p-3 bg-primary text-white rounded-full shadow-lg hover:bg-primary-600 transition-colors"
                      title="Add to Cart">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
        
        <div class="card-body">
          <a href="/product.html?id=${product.id}">
            <h3 class="font-semibold text-gray-800 hover:text-primary transition-colors line-clamp-2">
              ${utils.sanitizeHTML(product.name)}
            </h3>
          </a>
          
          <p class="text-sm text-gray-500 mt-1 line-clamp-2">
            ${utils.sanitizeHTML(utils.truncate(product.description || '', 80))}
          </p>
          
          <div class="flex items-center justify-between mt-4">
            <div class="flex items-center gap-2">
              <span class="text-lg font-bold text-primary">${utils.formatPrice(product.price)}</span>
              ${hasDiscount ? `
                <span class="text-sm text-gray-400 line-through">${utils.formatPrice(product.originalPrice)}</span>
              ` : ''}
            </div>
            
            ${product.rating ? `
              <div class="flex items-center gap-1 text-sm">
                <svg class="w-4 h-4 text-yellow-400 fill-current" viewBox="0 0 20 20">
                  <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"/>
                </svg>
                <span class="text-gray-600">${product.rating}</span>
              </div>
            ` : ''}
          </div>
          
          ${product.variants?.length > 0 ? `
            <div class="flex gap-2 mt-3">
              ${product.variants.slice(0, 4).map(variant => `
                <span class="text-xs px-2 py-1 bg-gray-100 rounded">${variant.name}</span>
              `).join('')}
              ${product.variants.length > 4 ? `<span class="text-xs text-gray-500">+${product.variants.length - 4}</span>` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }
  
  /**
   * Render categories
   */
  renderCategories() {
    const container = document.getElementById('categories');
    if (!container) return;
    
    const allCategory = `
      <button onclick="store.filterByCategory(null)" 
              class="px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${!this.currentCategory ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}">
        All Products
      </button>
    `;
    
    const categoriesHtml = this.categories.map(category => `
      <button onclick="store.filterByCategory('${category.id}')" 
              class="px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${this.currentCategory === category.id ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}">
        ${utils.sanitizeHTML(category.name)}
      </button>
    `).join('');
    
    container.innerHTML = allCategory + categoriesHtml;
  }
  
  /**
   * Render empty state
   * @returns {string} HTML string
   */
  renderEmptyState() {
    return `
      <div class="col-span-full flex flex-col items-center justify-center py-16 text-center">
        <svg class="w-24 h-24 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" 
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
        </svg>
        <h3 class="text-xl font-semibold text-gray-600 mb-2">No products found</h3>
        <p class="text-gray-500">Try adjusting your search or filter criteria</p>
        <button onclick="store.filterByCategory(null); document.getElementById('search-input').value = '';" 
                class="mt-4 text-primary hover:underline">
          Clear all filters
        </button>
      </div>
    `;
  }
  
  /**
   * Show/hide loading state
   * @param {boolean} show - Show loading
   */
  showLoading(show) {
    this.loading = show;
    const spinner = document.getElementById('loading-spinner');
    const grid = document.getElementById('product-grid');
    
    if (spinner) {
      spinner.style.display = show ? 'flex' : 'none';
    }
    
    if (grid && show) {
      grid.innerHTML = this.renderSkeletonCards();
    }
  }
  
  /**
   * Render skeleton loading cards
   * @returns {string} HTML string
   */
  renderSkeletonCards() {
    return Array(8).fill(`
      <div class="card animate-pulse">
        <div class="skeleton-image"></div>
        <div class="card-body">
          <div class="skeleton-title mb-2"></div>
          <div class="skeleton-text mb-2"></div>
          <div class="skeleton-text w-1/2"></div>
        </div>
      </div>
    `).join('');
  }
  
  /**
   * Get demo products (for testing without Firestore)
   * @returns {Array} Demo products
   */
  getDemoProducts() {
    return [
      {
        id: 'demo-1',
        name: 'Classic White T-Shirt',
        description: 'A comfortable and stylish white t-shirt made from 100% organic cotton.',
        price: 29.99,
        originalPrice: 39.99,
        images: ['/assets/images/placeholder.svg'],
        category: 'Clothing',
        categoryId: 'cat-1',
        rating: 4.5,
        isNew: true,
        stock: 50
      },
      {
        id: 'demo-2',
        name: 'Wireless Bluetooth Headphones',
        description: 'High-quality wireless headphones with noise cancellation and 30-hour battery life.',
        price: 149.99,
        images: ['/assets/images/placeholder.svg'],
        category: 'Electronics',
        categoryId: 'cat-2',
        rating: 4.8,
        stock: 25
      },
      {
        id: 'demo-3',
        name: 'Leather Crossbody Bag',
        description: 'Genuine leather crossbody bag with adjustable strap and multiple compartments.',
        price: 89.99,
        originalPrice: 119.99,
        images: ['/assets/images/placeholder.svg'],
        category: 'Accessories',
        categoryId: 'cat-3',
        rating: 4.3,
        stock: 15
      },
      {
        id: 'demo-4',
        name: 'Running Sneakers',
        description: 'Lightweight and responsive running shoes with cushioned sole.',
        price: 129.99,
        images: ['/assets/images/placeholder.svg'],
        category: 'Footwear',
        categoryId: 'cat-4',
        rating: 4.6,
        isNew: true,
        stock: 30
      },
      {
        id: 'demo-5',
        name: 'Minimalist Watch',
        description: 'Elegant minimalist watch with Japanese quartz movement.',
        price: 199.99,
        images: ['/assets/images/placeholder.svg'],
        category: 'Accessories',
        categoryId: 'cat-3',
        rating: 4.9,
        stock: 10
      },
      {
        id: 'demo-6',
        name: 'Denim Jacket',
        description: 'Classic denim jacket with vintage wash and comfortable fit.',
        price: 79.99,
        images: ['/assets/images/placeholder.svg'],
        category: 'Clothing',
        categoryId: 'cat-1',
        rating: 4.4,
        stock: 20
      }
    ];
  }
  
  /**
   * Get demo categories
   * @returns {Array} Demo categories
   */
  getDemoCategories() {
    return [
      { id: 'cat-1', name: 'Clothing', order: 1 },
      { id: 'cat-2', name: 'Electronics', order: 2 },
      { id: 'cat-3', name: 'Accessories', order: 3 },
      { id: 'cat-4', name: 'Footwear', order: 4 }
    ];
  }
}

// Initialize store
const store = new Store();

// Global functions for product actions
function quickView(productId) {
  window.location.href = `/product.html?id=${productId}`;
}

function addToCartFromCard(productId) {
  const product = store.products.find(p => p.id === productId);
  if (product) {
    cart.addItem(product, 1);
  }
}

// Export store globally
window.store = store;
window.quickView = quickView;
window.addToCartFromCard = addToCartFromCard;