// ============================================
// NOTIFICATION SYSTEM
// Supports EmailJS, SMS (Twilio), and WhatsApp
// ============================================

class NotificationService {
  constructor() {
    this.config = {
      emailjs: {
        serviceId: 'YOUR_SERVICE_ID',    // Replace with EmailJS service ID
        templateId: 'YOUR_TEMPLATE_ID',  // Replace with EmailJS template ID
        publicKey: 'YOUR_PUBLIC_KEY'     // Replace with EmailJS public key
      },
      whatsapp: {
        phoneNumber: '+1234567890'       // Your WhatsApp number
      }
    };
    this.initialized = false;
  }

  /**
   * Initialize EmailJS
   */
  init() {
    if (typeof emailjs !== 'undefined' && !this.initialized) {
      emailjs.init(this.config.emailjs.publicKey);
      this.initialized = true;
    }
  }

  /**
   * Send order confirmation email
   * @param {Object} order - Order data
   * @returns {Promise<boolean>} Success status
   */
  async sendOrderConfirmation(order) {
    const templateParams = {
      to_email: order.customer.email,
      to_name: order.customer.name || 'Customer',
      order_number: order.orderNumber,
      order_total: this.formatPrice(order.total),
      order_items: this.formatOrderItems(order.items),
      shipping_name: order.shipping.name,
      shipping_address: `${order.shipping.address}, ${order.shipping.city}, ${order.shipping.zip}`,
      bank_name: 'First National Bank',  // Get from config
      account_name: 'My Store LLC',
      account_number: '1234567890',
      payment_reference: order.orderNumber
    };

    try {
      await this.sendEmail('order_confirmation', templateParams);
      return true;
    } catch (error) {
      console.error('Failed to send order confirmation:', error);
      return false;
    }
  }

  /**
   * Send order status update email
   * @param {Object} order - Order data
   * @param {string} newStatus - New order status
   * @returns {Promise<boolean>} Success status
   */
  async sendStatusUpdate(order, newStatus) {
    const statusMessages = {
      confirmed: 'Your order has been confirmed and is being prepared.',
      shipped: 'Great news! Your order has been shipped.',
      delivered: 'Your order has been delivered. Thank you for shopping with us!'
    };

    const templateParams = {
      to_email: order.customer.email,
      to_name: order.customer.name || 'Customer',
      order_number: order.orderNumber,
      status: newStatus,
      status_message: statusMessages[newStatus] || 'Your order status has been updated.',
      tracking_url: `${window.location.origin}/order-tracking.html?order=${order.orderNumber}`
    };

    try {
      await this.sendEmail('status_update', templateParams);
      return true;
    } catch (error) {
      console.error('Failed to send status update:', error);
      return false;
    }
  }

  /**
   * Send email via EmailJS
   * @param {string} templateName - Template name
   * @param {Object} params - Template parameters
   */
  async sendEmail(templateName, params) {
    if (!this.initialized) {
      this.init();
    }

    // Check if EmailJS is available
    if (typeof emailjs === 'undefined') {
      console.warn('EmailJS not loaded. Email not sent.');
      console.log('Email would have been sent with params:', params);
      return;
    }

    try {
      await emailjs.send(
        this.config.emailjs.serviceId,
        templateName,
        params,
        this.config.emailjs.publicKey
      );
      console.log('Email sent successfully');
    } catch (error) {
      console.error('Email send failed:', error);
      throw error;
    }
  }

  /**
   * Send WhatsApp message (via link)
   * @param {string} phone - Customer phone
   * @param {string} message - Message content
   */
  sendWhatsApp(phone, message) {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
  }

  /**
   * Generate WhatsApp order message
   * @param {Object} order - Order data
   * @returns {string} Formatted message
   */
  generateWhatsAppMessage(order) {
    let message = `*New Order Received!*\n\n`;
    message += `Order: ${order.orderNumber}\n`;
    message += `Customer: ${order.customer.name}\n`;
    message += `Email: ${order.customer.email}\n`;
    message += `Phone: ${order.customer.phone}\n\n`;
    message += `*Items:*\n`;
    
    order.items.forEach(item => {
      message += `- ${item.name} x${item.quantity} = ${this.formatPrice(item.price * item.quantity)}\n`;
    });
    
    message += `\n*Total: ${this.formatPrice(order.total)}*\n`;
    message += `Status: ${order.status}\n`;
    
    return message;
  }

  /**
   * Show browser notification
   * @param {string} title - Notification title
   * @param {string} body - Notification body
   * @param {string} icon - Notification icon URL
   */
  showBrowserNotification(title, body, icon = '/assets/images/placeholder.svg') {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon });
    } else if ('Notification' in window && Notification.permission !== 'denied') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification(title, { body, icon });
        }
      });
    }
  }

  /**
   * Show in-app toast notification
   * @param {string} message - Message to display
   * @param {string} type - Type: success, error, warning, info
   * @param {number} duration - Duration in ms
   */
  showToast(message, type = 'info', duration = 3000) {
    // Remove existing toasts
    document.querySelectorAll('.app-toast').forEach(t => t.remove());
    
    const colors = {
      success: 'bg-green-500',
      error: 'bg-red-500',
      warning: 'bg-yellow-500',
      info: 'bg-blue-500'
    };
    
    const icons = {
      success: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>',
      error: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>',
      warning: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>',
      info: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>'
    };
    
    const toast = document.createElement('div');
    toast.className = `app-toast fixed bottom-4 right-4 ${colors[type]} text-white px-6 py-4 rounded-lg shadow-lg z-50 flex items-center gap-3 max-w-sm`;
    toast.style.animation = 'slideIn 0.3s ease-out';
    toast.innerHTML = `
      <svg class="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        ${icons[type]}
      </svg>
      <span class="flex-1">${message}</span>
      <button onclick="this.parentElement.remove()" class="ml-2 hover:opacity-75">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.style.animation = 'slideOut 0.3s ease-in forwards';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  /**
   * Format price for display
   * @param {number} price
   * @returns {string}
   */
  formatPrice(price) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(price);
  }

  /**
   * Format order items for email
   * @param {Array} items
   * @returns {string}
   */
  formatOrderItems(items) {
    return items.map(item => 
      `${item.name} (x${item.quantity}) - ${this.formatPrice(item.price * item.quantity)}`
    ).join('\n');
  }
}

// Create global instance
const notifications = new NotificationService();

// Initialize when DOM loads
document.addEventListener('DOMContentLoaded', () => {
  notifications.init();
});

// Export globally
window.notifications = notifications;