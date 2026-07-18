// ============================================
// ENHANCED CHECKOUT WITH INVENTORY & NOTIFICATIONS
// ============================================

class EnhancedCheckout extends CheckoutFlow {
  constructor() {
    super();
    this.inventoryManager = null;
    this.notificationService = null;
  }

  /**
   * Initialize enhanced checkout
   */
  async init() {
    // Initialize services
    if (window.inventory) {
      this.inventoryManager = inventory;
      await this.inventoryManager.loadInventory();
    }
    
    if (window.notifications) {
      this.notificationService = notifications;
    }
    
    // Call parent init
    super.init();
  }

  /**
   * Submit order with inventory check and notifications
   */
  async submitOrder() {
    const btn = document.getElementById('submit-order-btn');
    btn.disabled = true;
    btn.textContent = 'Processing...';

    try {
      // Check inventory availability
      if (this.inventoryManager) {
        const availability = this.checkInventoryAvailability();
        if (!availability.success) {
          utils.showToast(availability.message, 'error');
          btn.disabled = false;
          btn.textContent = "I've Made the Payment";
          return;
        }
      }

      // Create order data
      const orderData = this.createOrderData();

      // Save order to Firestore
      try {
        await db.collection('stores').doc(CONFIG.storeId).collection('orders').add(orderData);
      } catch (e) {
        console.log('Firestore not available, saving locally');
        const orders = utils.storage.get('orders', []);
        orders.push({ id: utils.generateId(), ...orderData });
        utils.storage.set('orders', orders);
      }

      // Reserve inventory
      if (this.inventoryManager) {
        await this.inventoryManager.reserveStock(orderData.items);
      }

      // Send notifications
      await this.sendNotifications(orderData);

      // Clear cart
      cart.clear();

      // Show confirmation
      this.showConfirmation(orderData.orderNumber);

    } catch (error) {
      console.error('Error submitting order:', error);
      utils.showToast('Error submitting order. Please try again.', 'error');
      btn.disabled = false;
      btn.textContent = "I've Made the Payment";
    }
  }

  /**
   * Check inventory availability for all items
   * @returns {Object} Availability check result
   */
  checkInventoryAvailability() {
    for (const item of this.orderData.items) {
      const check = this.inventoryManager.checkAvailability(item.id, item.quantity);
      if (!check.available) {
        return {
          success: false,
          message: `"${item.name}" - ${check.message}`
        };
      }
    }
    return { success: true };
  }

  /**
   * Create complete order data
   * @returns {Object} Order data
   */
  createOrderData() {
    return {
      orderNumber: this.orderData.reference,
      customer: this.orderData.customer,
      shipping: this.orderData.shipping,
      items: this.orderData.items.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        image: item.image,
        variants: item.variants
      })),
      subtotal: this.orderData.totals.subtotal,
      shippingCost: this.orderData.totals.shipping,
      tax: this.orderData.totals.tax,
      total: this.orderData.totals.total,
      status: 'pending',
      payment: {
        method: 'bank_transfer',
        status: 'awaiting',
        reference: this.orderData.reference,
        amount: this.orderData.totals.total
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  /**
   * Send order notifications
   * @param {Object} orderData - Order data
   */
  async sendNotifications(orderData) {
    if (!this.notificationService) return;

    try {
      // Send order confirmation email
      await this.notificationService.sendOrderConfirmation(orderData);
      
      // Show success toast
      utils.showToast('Order placed successfully! Check your email for confirmation.', 'success');
      
    } catch (error) {
      console.error('Notification error:', error);
      // Don't block order for notification failures
      utils.showToast('Order placed successfully!', 'success');
    }
  }

  /**
   * Show order confirmation
   * @param {string} orderNumber - Order number
   */
  showConfirmation(orderNumber) {
    // Hide all steps
    document.querySelectorAll('.checkout-step').forEach(step => {
      step.style.display = 'none';
    });

    // Show confirmation
    const confirmation = document.getElementById('checkout-step-confirmation');
    confirmation.style.display = 'block';
    document.getElementById('order-number').textContent = orderNumber;

    // Show WhatsApp button for admin notification
    this.addWhatsAppNotification(orderNumber);
  }

  /**
   * Add WhatsApp notification option
   * @param {string} orderNumber - Order number
   */
  addWhatsAppNotification(orderNumber) {
    const confirmation = document.getElementById('checkout-step-confirmation');
    const whatsappBtn = document.createElement('div');
    whatsappBtn.className = 'mt-6';
    whatsappBtn.innerHTML = `
      <p class="text-sm text-gray-600 mb-3">Notify us about your payment via WhatsApp:</p>
      <button onclick="enhancedCheckout.sendWhatsAppNotification('${orderNumber}')" 
              class="inline-flex items-center gap-2 px-6 py-3 bg-green-500 text-white rounded-lg font-semibold hover:bg-green-600 transition-colors">
        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
        Send via WhatsApp
      </button>
    `;
    confirmation.appendChild(whatsappBtn);
  }

  /**
   * Send WhatsApp notification
   * @param {string} orderNumber - Order number
   */
  sendWhatsAppNotification(orderNumber) {
    if (!this.notificationService) return;

    const orderData = {
      orderNumber,
      customer: this.orderData.customer,
      shipping: this.orderData.shipping,
      items: this.orderData.items,
      total: this.orderData.totals.total,
      status: 'pending'
    };

    const message = this.notificationService.generateWhatsAppMessage(orderData);
    const phone = this.notificationService.config.whatsapp.phoneNumber.replace(/[^0-9]/g, '');
    
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  }
}

// Initialize enhanced checkout
const enhancedCheckout = new EnhancedCheckout();
window.enhancedCheckout = enhancedCheckout;