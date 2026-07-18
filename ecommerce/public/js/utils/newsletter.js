// ============================================
// NEWSLETTER SUBSCRIPTION
// ============================================

class Newsletter {
  constructor() {
    this.subscribers = [];
  }

  /**
   * Render newsletter section
   * @param {string} position - 'footer' or 'inline'
   * @returns {string} HTML string
   */
  render(position = 'footer') {
    const styles = {
      footer: 'bg-gray-800 text-white py-12',
      inline: 'bg-primary-50 py-8',
      banner: 'bg-gradient-to-r from-primary to-primary-600 text-white py-16'
    };
    
    return `
      <section class="${styles[position] || styles.footer}">
        <div class="max-w-4xl mx-auto px-4 text-center">
          <svg class="w-12 h-12 mx-auto mb-4 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
          </svg>
          <h3 class="text-2xl font-bold mb-2">Subscribe to Our Newsletter</h3>
          <p class="mb-6 ${position === 'footer' ? 'text-gray-300' : 'text-gray-600'}">
            Get exclusive offers, new arrivals, and styling tips delivered to your inbox.
          </p>
          <form id="newsletter-form" onsubmit="newsletter.subscribe(event)" class="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <input type="email" 
                   id="newsletter-email"
                   placeholder="Enter your email" 
                   required
                   class="flex-1 px-4 py-3 rounded-lg text-gray-900 focus:ring-2 focus:ring-white">
            <button type="submit" 
                    class="px-6 py-3 ${position === 'footer' ? 'bg-white text-gray-900 hover:bg-gray-100' : 'bg-primary text-white hover:bg-primary-600'} rounded-lg font-semibold transition-colors">
              Subscribe
            </button>
          </form>
          <p class="text-xs mt-4 ${position === 'footer' ? 'text-gray-400' : 'text-gray-500'}">
            We respect your privacy. Unsubscribe at any time.
          </p>
          <div id="newsletter-message" class="mt-4 hidden"></div>
        </div>
      </section>
    `;
  }

  /**
   * Subscribe to newsletter
   * @param {Event} e - Form event
   */
  async subscribe(e) {
    e.preventDefault();
    
    const email = document.getElementById('newsletter-email').value;
    const messageEl = document.getElementById('newsletter-message');
    
    if (!email) return;
    
    // Check if already subscribed
    const subscribers = JSON.parse(localStorage.getItem('newsletter_subscribers') || '[]');
    if (subscribers.includes(email)) {
      messageEl.textContent = 'You are already subscribed!';
      messageEl.className = 'mt-4 text-yellow-600';
      messageEl.classList.remove('hidden');
      return;
    }
    
    try {
      // Try to save to Firestore
      await db.collection('stores').doc(CONFIG.storeId).collection('newsletter').add({
        email,
        subscribedAt: new Date().toISOString(),
        source: 'website'
      });
    } catch (error) {
      console.log('Firestore not available, saving locally');
    }
    
    // Save locally as backup
    subscribers.push(email);
    localStorage.setItem('newsletter_subscribers', JSON.stringify(subscribers));
    
    messageEl.textContent = 'Thank you for subscribing! 🎉';
    messageEl.className = 'mt-4 text-green-600';
    messageEl.classList.remove('hidden');
    
    document.getElementById('newsletter-email').value = '';
    
    // Show notification
    if (window.notifications) {
      notifications.showToast('Thanks for subscribing!', 'success');
    }
  }

  /**
   * Get all subscribers (admin only)
   * @returns {Promise<Array>} Subscribers list
   */
  async getSubscribers() {
    try {
      const snapshot = await db.collection('stores').doc(CONFIG.storeId).collection('newsletter').get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      return JSON.parse(localStorage.getItem('newsletter_subscribers') || '[]').map(email => ({ email }));
    }
  }
}

const newsletter = new Newsletter();
window.newsletter = newsletter;