// ============================================
// QUICK VIEW MODAL
// ============================================

class QuickViewModal {
  constructor() {
    this.product = null;
    this.quantity = 1;
    this.selectedVariants = {};
    this.isOpen = false;
  }

  /**
   * Render quick view modal
   */
  render() {
    const modal = document.createElement('div');
    modal.id = 'quick-view-modal';
    modal.className = 'fixed inset-0 z-50 hidden items-center justify-center p-4';
    modal.innerHTML = `
      <div class="absolute inset-0 bg-black bg-opacity-50" onclick="quickView.close()"></div>
      <div class="relative bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <button onclick="quickView.close()" class="absolute top-4 right-4 z-10 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
        <div id="quick-view-content" class="flex flex-col md:flex-row">
          <!-- Content loaded dynamically -->
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  /**
   * Open quick view for a product
   * @param {string} productId - Product ID
   */
  async open(productId) {
    if (!document.getElementById('quick-view-modal')) {
      this.render();
    }
    
    const modal = document.getElementById('quick-view-modal');
    const content = document.getElementById('quick-view-content');
    
    // Show loading
    content.innerHTML = `
      <div class="flex items-center justify-center w-full h-64">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    `;
    
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    this.isOpen = true;
    document.body.style.overflow = 'hidden';
    
    // Load product
    try {
      const doc = await db.collection('stores').doc(CONFIG.storeId).collection('products').doc(productId).get();
      if (doc.exists) {
        this.product = { id: doc.id, ...doc.data() };
      } else {
        this.product = this.getDemoProduct(productId);
      }
    } catch (e) {
      this.product = this.getDemoProduct(productId);
    }
    
    this.quantity = 1;
    this.selectedVariants = {};
    this.renderContent();
  }

  /**
   * Close quick view
   */
  close() {
    const modal = document.getElementById('quick-view-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    this.isOpen = false;
    this.product = null;
    document.body.style.overflow = '';
  }

  /**
   * Render modal content
   */
  renderContent() {
    const content = document.getElementById('quick-view-content');
    const p = this.product;
    
    if (!p) return;
    
    const imageUrl = p.images?.[0] || '/assets/images/placeholder.svg';
    const hasDiscount = p.originalPrice && p.originalPrice > p.price;
    const discount = hasDiscount ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
    
    content.innerHTML = `
      <!-- Image -->
      <div class="md:w-1/2 relative">
        <div class="aspect-square">
          <img src="${imageUrl}" alt="${p.name}" class="w-full h-full object-cover rounded-t-2xl md:rounded-l-2xl md:rounded-tr-none">
        </div>
        ${hasDiscount ? `<span class="absolute top-4 left-4 bg-red-500 text-white text-sm font-bold px-3 py-1 rounded-full">-${discount}%</span>` : ''}
        ${p.isNew ? '<span class="absolute top-4 left-4 bg-blue-500 text-white text-sm font-bold px-3 py-1 rounded-full">New</span>' : ''}
      </div>
      
      <!-- Details -->
      <div class="md:w-1/2 p-6">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">${p.name}</h2>
        
        <!-- Rating -->
        <div class="flex items-center gap-2 mb-4">
          <div class="flex text-yellow-400">
            ${this.renderStars(p.rating || 0)}
          </div>
          <span class="text-sm text-gray-500">(${p.rating || 0})</span>
        </div>
        
        <!-- Price -->
        <div class="flex items-center gap-3 mb-4">
          <span class="text-3xl font-bold text-primary">$${p.price.toFixed(2)}</span>
          ${hasDiscount ? `<span class="text-lg text-gray-400 line-through">$${p.originalPrice.toFixed(2)}</span>` : ''}
        </div>
        
        <!-- Description -->
        <p class="text-gray-600 mb-6 line-clamp-3">${p.description || ''}</p>
        
        <!-- Variants -->
        ${p.variants?.length ? this.renderVariants() : ''}
        
        <!-- Quantity -->
        <div class="mb-6">
          <label class="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
          <div class="flex items-center gap-3">
            <button onclick="quickView.updateQuantity(-1)" class="w-10 h-10 border border-gray-300 rounded-lg hover:bg-gray-100">-</button>
            <span id="qv-quantity" class="w-12 text-center text-lg font-semibold">1</span>
            <button onclick="quickView.updateQuantity(1)" class="w-10 h-10 border border-gray-300 rounded-lg hover:bg-gray-100">+</button>
            <span class="text-sm text-gray-500 ml-2">(${p.stock || 0} available)</span>
          </div>
        </div>
        
        <!-- Actions -->
        <div class="flex gap-4">
          <button onclick="quickView.addToCart()" 
                  class="flex-1 bg-primary text-white py-3 rounded-xl font-semibold hover:bg-primary-600 transition-colors flex items-center justify-center gap-2">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/>
            </svg>
            Add to Cart
          </button>
          <a href="/product.html?id=${p.id}" 
             class="px-6 py-3 border-2 border-primary text-primary rounded-xl font-semibold hover:bg-primary hover:text-white transition-colors">
            View Details
          </a>
        </div>
        
        <!-- Features -->
        <div class="mt-6 pt-6 border-t space-y-2">
          <div class="flex items-center gap-2 text-sm text-gray-600">
            <svg class="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
            </svg>
            Free shipping over $50
          </div>
          <div class="flex items-center gap-2 text-sm text-gray-600">
            <svg class="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
            </svg>
            30-day returns
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Render star rating
   */
  renderStars(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
      if (i <= Math.floor(rating)) {
        stars += '<svg class="w-4 h-4 fill-current" viewBox="0 0 20 20"><path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"/></svg>';
      } else {
        stars += '<svg class="w-4 h-4 fill-current text-gray-300" viewBox="0 0 20 20"><path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"/></svg>';
      }
    }
    return stars;
  }

  /**
   * Render variant selectors
   */
  renderVariants() {
    if (!this.product?.variants?.length) return '';
    
    return this.product.variants.map(variant => `
      <div class="mb-4">
        <label class="block text-sm font-medium text-gray-700 mb-2">${variant.name}</label>
        <div class="flex flex-wrap gap-2">
          ${variant.options.map((opt, i) => `
            <button onclick="quickView.selectVariant('${variant.name}', '${opt}', this)"
                    class="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:border-primary ${i === 0 ? 'bg-primary text-white border-primary' : ''}">
              ${opt}
            </button>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  /**
   * Select variant
   */
  selectVariant(name, value, btn) {
    this.selectedVariants[name] = value;
    const siblings = btn.parentElement.querySelectorAll('button');
    siblings.forEach(s => s.classList.remove('bg-primary', 'text-white', 'border-primary'));
    btn.classList.add('bg-primary', 'text-white', 'border-primary');
  }

  /**
   * Update quantity
   */
  updateQuantity(delta) {
    this.quantity = Math.max(1, Math.min(this.product?.stock || 10, this.quantity + delta));
    document.getElementById('qv-quantity').textContent = this.quantity;
  }

  /**
   * Add to cart
   */
  addToCart() {
    if (!this.product) return;
    
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existingIndex = cart.findIndex(c => 
      c.id === this.product.id && 
      JSON.stringify(c.variants) === JSON.stringify(this.selectedVariants)
    );
    
    if (existingIndex > -1) {
      cart[existingIndex].quantity += this.quantity;
    } else {
      cart.push({
        id: this.product.id,
        name: this.product.name,
        price: this.product.price,
        image: this.product.images?.[0] || '/assets/images/placeholder.svg',
        quantity: this.quantity,
        variants: { ...this.selectedVariants }
      });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    
    // Show success notification
    if (window.notifications) {
      notifications.showToast(`${this.product.name} added to cart!`, 'success');
    }
    
    // Update cart UI
    if (window.cart) {
      cart.updateUI?.();
    }
    
    this.close();
  }

  /**
   * Get demo product
   */
  getDemoProduct(id) {
    return {
      id: id,
      name: 'Classic White T-Shirt',
      description: 'A comfortable and stylish white t-shirt made from 100% organic cotton. Perfect for everyday wear.',
      price: 29.99,
      originalPrice: 39.99,
      images: ['/assets/images/placeholder.svg'],
      category: 'clothing',
      rating: 4.5,
      stock: 50,
      isNew: true,
      variants: [
        { name: 'Size', options: ['S', 'M', 'L', 'XL'] },
        { name: 'Color', options: ['White', 'Black', 'Gray'] }
      ]
    };
  }
}

// Create global instance
const quickView = new QuickViewModal();

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  quickView.render();
});

// Export globally
window.quickView = quickView;