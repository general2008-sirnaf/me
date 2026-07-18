// ============================================
// INVENTORY MANAGEMENT SYSTEM
// ============================================

class InventoryManager {
  constructor() {
    this.products = [];
    this.lowStockThreshold = 10;
    this.outOfStockThreshold = 0;
  }

  /**
   * Load all products with inventory data
   * @returns {Promise<Array>} Products array
   */
  async loadInventory() {
    try {
      const snapshot = await db.collection('stores').doc(CONFIG.storeId).collection('products').get();
      this.products = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      return this.products;
    } catch (error) {
      console.error('Error loading inventory:', error);
      return [];
    }
  }

  /**
   * Get product stock status
   * @param {Object} product - Product object
   * @returns {Object} Stock status info
   */
  getStockStatus(product) {
    const stock = product.stock || 0;
    
    if (stock <= this.outOfStockThreshold) {
      return {
        status: 'out_of_stock',
        label: 'Out of Stock',
        color: 'red',
        available: false
      };
    } else if (stock <= this.lowStockThreshold) {
      return {
        status: 'low_stock',
        label: 'Low Stock',
        color: 'yellow',
        available: true
      };
    } else {
      return {
        status: 'in_stock',
        label: 'In Stock',
        color: 'green',
        available: true
      };
    }
  }

  /**
   * Check if product is available for purchase
   * @param {string} productId - Product ID
   * @param {number} quantity - Requested quantity
   * @returns {Object} Availability check result
   */
  checkAvailability(productId, quantity = 1) {
    const product = this.products.find(p => p.id === productId);
    
    if (!product) {
      return {
        available: false,
        message: 'Product not found',
        maxQuantity: 0
      };
    }
    
    const stock = product.stock || 0;
    
    if (stock <= 0) {
      return {
        available: false,
        message: 'This product is out of stock',
        maxQuantity: 0
      };
    }
    
    if (quantity > stock) {
      return {
        available: false,
        message: `Only ${stock} items available`,
        maxQuantity: stock
      };
    }
    
    return {
      available: true,
      message: 'In stock',
      maxQuantity: stock,
      stock: stock
    };
  }

  /**
   * Reserve stock for an order (decrement inventory)
   * @param {Array} items - Order items
   * @returns {Promise<Object>} Result with success status
   */
  async reserveStock(items) {
    const batch = db.batch();
    const errors = [];
    
    for (const item of items) {
      const productRef = db.collection('stores').doc(CONFIG.storeId).collection('products').doc(item.id);
      
      try {
        const productDoc = await productRef.get();
        
        if (!productDoc.exists) {
          errors.push({ productId: item.id, error: 'Product not found' });
          continue;
        }
        
        const currentStock = productDoc.data().stock || 0;
        const newStock = currentStock - item.quantity;
        
        if (newStock < 0) {
          errors.push({ 
            productId: item.id, 
            error: `Insufficient stock. Available: ${currentStock}, Requested: ${item.quantity}` 
          });
          continue;
        }
        
        batch.update(productRef, { 
          stock: newStock,
          updatedAt: new Date().toISOString()
        });
        
      } catch (error) {
        errors.push({ productId: item.id, error: error.message });
      }
    }
    
    if (errors.length > 0) {
      return {
        success: false,
        errors: errors,
        message: 'Some items could not be reserved'
      };
    }
    
    try {
      await batch.commit();
      return {
        success: true,
        message: 'Stock reserved successfully'
      };
    } catch (error) {
      return {
        success: false,
        errors: [{ error: error.message }],
        message: 'Failed to reserve stock'
      };
    }
  }

  /**
   * Restore stock (for cancelled orders)
   * @param {Array} items - Order items
   * @returns {Promise<Object>} Result
   */
  async restoreStock(items) {
    const batch = db.batch();
    
    for (const item of items) {
      const productRef = db.collection('stores').doc(CONFIG.storeId).collection('products').doc(item.id);
      
      batch.update(productRef, { 
        stock: firebase.firestore.FieldValue.increment(item.quantity),
        updatedAt: new Date().toISOString()
      });
    }
    
    try {
      await batch.commit();
      return { success: true, message: 'Stock restored successfully' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  /**
   * Update product stock directly
   * @param {string} productId - Product ID
   * @param {number} newStock - New stock value
   * @returns {Promise<Object>} Result
   */
  async updateStock(productId, newStock) {
    if (newStock < 0) {
      return { success: false, message: 'Stock cannot be negative' };
    }
    
    try {
      await db.collection('stores').doc(CONFIG.storeId).collection('products').doc(productId).update({
        stock: newStock,
        updatedAt: new Date().toISOString()
      });
      return { success: true, message: 'Stock updated' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  /**
   * Get low stock products
   * @returns {Array} Products with low stock
   */
  getLowStockProducts() {
    return this.products.filter(p => {
      const stock = p.stock || 0;
      return stock > 0 && stock <= this.lowStockThreshold;
    });
  }

  /**
   * Get out of stock products
   * @returns {Array} Products with zero stock
   */
  getOutOfStockProducts() {
    return this.products.filter(p => (p.stock || 0) <= 0);
  }

  /**
   * Get inventory summary
   * @returns {Object} Inventory statistics
   */
  getSummary() {
    const totalProducts = this.products.length;
    const totalStock = this.products.reduce((sum, p) => sum + (p.stock || 0), 0);
    const lowStock = this.getLowStockProducts().length;
    const outOfStock = this.getOutOfStockProducts().length;
    const totalValue = this.products.reduce((sum, p) => sum + ((p.stock || 0) * (p.price || 0)), 0);
    
    return {
      totalProducts,
      totalStock,
      lowStock,
      outOfStock,
      totalValue
    };
  }

  /**
   * Render stock badge HTML
   * @param {Object} product - Product
   * @returns {string} HTML string
   */
  renderStockBadge(product) {
    const status = this.getStockStatus(product);
    const colors = {
      red: 'bg-red-100 text-red-800',
      yellow: 'bg-yellow-100 text-yellow-800',
      green: 'bg-green-100 text-green-800'
    };
    
    return `<span class="px-2 py-1 text-xs font-medium rounded-full ${colors[status.color]}">${status.label} (${product.stock || 0})</span>`;
  }

  /**
   * Render stock input for admin
   * @param {Object} product - Product
   * @returns {string} HTML string
   */
  renderStockInput(product) {
    const status = this.getStockStatus(product);
    return `
      <div class="flex items-center gap-2">
        <input type="number" 
               value="${product.stock || 0}" 
               min="0"
               onchange="inventory.updateStock('${product.id}', parseInt(this.value))"
               class="w-20 px-2 py-1 text-sm border rounded focus:ring-2 focus:ring-primary">
        <span class="text-xs ${status.color === 'red' ? 'text-red-600' : status.color === 'yellow' ? 'text-yellow-600' : 'text-gray-500'}">
          ${status.label}
        </span>
      </div>
    `;
  }
}

// Create global instance
const inventory = new InventoryManager();

// Export globally
window.inventory = inventory;