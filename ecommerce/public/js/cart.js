// ============================================
// SHOPPING CART
// ============================================

class ShoppingCart {
  constructor() {
    this.items = utils.storage.get('cart', []);
    this.listeners = [];
    this.load();
  }
  
  /**
   * Load cart from localStorage
   */
  load() {
    this.items = utils.storage.get('cart', []);
    this.notify();
  }
  
  /**
   * Save cart to localStorage
   */
  save() {
    utils.storage.set('cart', this.items);
    this.notify();
  }
  
  /**
   * Subscribe to cart changes
   * @param {Function} callback - Callback function
   */
  onChange(callback) {
    this.listeners.push(callback);
  }
  
  /**
   * Notify all listeners of cart changes
   */
  notify() {
    this.listeners.forEach(callback => callback(this));
    this.updateUI();
  }
  
  /**
   * Add item to cart
   * @param {Object} product - Product object
   * @param {number} quantity - Quantity to add
   * @param {Object} options - Product options (size, color, etc.)
   * @returns {boolean} Success status
   */
  addItem(product, quantity = 1, options = {}) {
    if (!product || !product.id) {
      console.error('Invalid product');
      return false;
    }
    
    if (quantity <= 0) {
      console.error('Quantity must be greater than 0');
      return false;
    }
    
    // Create unique item ID based on product and options
    const itemId = this.generateItemId(product.id, options);
    
    // Check if item already exists
    const existingIndex = this.items.findIndex(item => item.itemId === itemId);
    
    if (existingIndex > -1) {
      // Update quantity
      this.items[existingIndex].quantity += quantity;
    } else {
      // Add new item
      this.items.push({
        itemId,
        productId: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0] || '/assets/images/placeholder.svg',
        quantity,
        options,
        addedAt: new Date().toISOString()
      });
    }
    
    this.save();
    utils.showToast(`${product.name} added to cart`, 'success');
    return true;
  }
  
  /**
   * Generate unique item ID
   * @param {string} productId - Product ID
   * @param {Object} options - Product options
   * @returns {string} Unique item ID
   */
  generateItemId(productId, options) {
    const optionsString = Object.values(options).sort().join('-');
    return optionsString ? `${productId}-${optionsString}` : productId;
  }
  
  /**
   * Remove item from cart
   * @param {string} itemId - Item ID to remove
   */
  removeItem(itemId) {
    const index = this.items.findIndex(item => item.itemId === itemId);
    if (index > -1) {
      const item = this.items[index];
      this.items.splice(index, 1);
      this.save();
      utils.showToast(`${item.name} removed from cart`, 'info');
    }
  }
  
  /**
   * Update item quantity
   * @param {string} itemId - Item ID
   * @param {number} quantity - New quantity
   */
  updateQuantity(itemId, quantity) {
    const item = this.items.find(item => item.itemId === itemId);
    if (!item) return;
    
    if (quantity <= 0) {
      this.removeItem(itemId);
    } else {
      item.quantity = quantity;
      this.save();
    }
  }
  
  /**
   * Increment item quantity
   * @param {string} itemId - Item ID
   */
  incrementQuantity(itemId) {
    const item = this.items.find(item => item.itemId === itemId);
    if (item) {
      item.quantity += 1;
      this.save();
    }
  }
  
  /**
   * Decrement item quantity
   * @param {string} itemId - Item ID
   */
  decrementQuantity(itemId) {
    const item = this.items.find(item => item.itemId === itemId);
    if (item) {
      if (item.quantity > 1) {
        item.quantity -= 1;
        this.save();
      } else {
        this.removeItem(itemId);
      }
    }
  }
  
  /**
   * Clear all items from cart
   */
  clear() {
    this.items = [];
    this.save();
    utils.showToast('Cart cleared', 'info');
  }
  
  /**
   * Get all items
   * @returns {Array} Cart items
   */
  getItems() {
    return [...this.items];
  }
  
  /**
   * Get item count
   * @returns {number} Total item count
   */
  getItemCount() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }
  
  /**
   * Get subtotal
   * @returns {number} Subtotal amount
   */
  getSubtotal() {
    return this.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }
  
  /**
   * Get shipping cost
   * @param {number} subtotal - Order subtotal
   * @returns {number} Shipping cost
   */
  getShippingCost(subtotal) {
    // Free shipping over $50, otherwise $5.99
    return subtotal >= 50 ? 0 : 5.99;
  }
  
  /**
   * Get tax amount
   * @param {number} subtotal - Order subtotal
   * @param {number} taxRate - Tax rate (default: 0.08 = 8%)
   * @returns {number} Tax amount
   */
  getTax(subtotal, taxRate = 0.08) {
    return subtotal * taxRate;
  }
  
  /**
   * Get total (subtotal + shipping + tax)
   * @returns {Object} Price breakdown
   */
  getTotal() {
    const subtotal = this.getSubtotal();
    const shipping = this.getShippingCost(subtotal);
    const tax = this.getTax(subtotal);
    const total = subtotal + shipping + tax;
    
    return {
      subtotal,
      shipping,
      tax,
      total
    };
  }
  
  /**
   * Check if cart is empty
   * @returns {boolean} Is cart empty
   */
  isEmpty() {
    return this.items.length === 0;
  }
  
  /**
   * Get item by ID
   * @param {string} itemId - Item ID
   * @returns {Object|null} Cart item
   */
  getItem(itemId) {
    return this.items.find(item => item.itemId === itemId) || null;
  }
  
  /**
   * Update UI elements
   */
  updateUI() {
    // Update cart count badge
    const countEl = document.getElementById('cart-count');
    if (countEl) {
      const count = this.getItemCount();
      countEl.textContent = count;
      countEl.classList.toggle('hidden', count === 0);
    }
    
    // Update cart items container
    const cartItemsEl = document.getElementById('cart-items');
    if (cartItemsEl) {
      if (this.isEmpty()) {
        cartItemsEl.innerHTML = this.renderEmptyCart();
      } else {
        cartItemsEl.innerHTML = this.items.map(item => this.renderCartItem(item)).join('');
      }
    }
    
    // Update cart total
    const totalEl = document.getElementById('cart-total');
    if (totalEl) {
      const { total } = this.getTotal();
      totalEl.textContent = utils.formatPrice(total);
    }
    
    // Update subtotal
    const subtotalEl = document.getElementById('cart-subtotal');
    if (subtotalEl) {
      subtotalEl.textContent = utils.formatPrice(this.getSubtotal());
    }
    
    // Update checkout button state
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
      checkoutBtn.disabled = this.isEmpty();
      checkoutBtn.classList.toggle('opacity-50', this.isEmpty());
      checkoutBtn.classList.toggle('cursor-not-allowed', this.isEmpty());
    }
  }
  
  /**
   * Render empty cart message
   * @returns {string} HTML string
   */
  renderEmptyCart() {
    return `
      <div class="flex flex-col items-center justify-center py-12 text-center">
        <svg class="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" 
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/>
        </svg>
        <p class="text-gray-500 mb-2">Your cart is empty</p>
        <p class="text-sm text-gray-400">Add some products to get started</p>
      </div>
    `;
  }
  
  /**
   * Render cart item
   * @param {Object} item - Cart item
   * @returns {string} HTML string
   */
  renderCartItem(item) {
    const optionsHtml = Object.entries(item.options || {}).map(([key, value]) => 
      `<span class="text-xs text-gray-500">${key}: ${value}</span>`
    ).join(', ');
    
    return `
      <div class="cart-item" data-item-id="${item.itemId}">
        <img src="${item.image}" alt="${utils.sanitizeHTML(item.name)}" class="cart-item-image">
        <div class="cart-item-details">
          <h4 class="font-medium text-gray-800">${utils.sanitizeHTML(item.name)}</h4>
          ${optionsHtml ? `<div class="mt-1">${optionsHtml}</div>` : ''}
          <p class="text-primary font-semibold mt-1">${utils.formatPrice(item.price)}</p>
          <div class="cart-item-quantity mt-2">
            <button onclick="cart.decrementQuantity('${item.itemId}')" class="quantity-btn">-</button>
            <span class="w-8 text-center text-sm font-medium">${item.quantity}</span>
            <button onclick="cart.incrementQuantity('${item.itemId}')" class="quantity-btn">+</button>
          </div>
        </div>
        <button onclick="cart.removeItem('${item.itemId}')" 
                class="text-gray-400 hover:text-red-500 transition-colors p-1">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
          </svg>
        </button>
      </div>
    `;
  }
}

// Initialize cart globally
const cart = new ShoppingCart();

// Cart sidebar toggle
function toggleCart() {
  const sidebar = document.getElementById('cart-sidebar');
  if (sidebar) {
    sidebar.classList.toggle('open');
    sidebar.classList.toggle('closed');
  }
}

// Close cart when clicking outside
document.addEventListener('click', (e) => {
  const sidebar = document.getElementById('cart-sidebar');
  const cartBtn = document.querySelector('[onclick="toggleCart()"]');
  
  if (sidebar && sidebar.classList.contains('open')) {
    if (!sidebar.contains(e.target) && !cartBtn?.contains(e.target)) {
      sidebar.classList.remove('open');
      sidebar.classList.add('closed');
    }
  }
});

// Export cart globally
window.cart = cart;
window.toggleCart = toggleCart;