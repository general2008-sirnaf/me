// ============================================
// CLOUDINARY INTEGRATION
// ============================================

const CLOUDINARY_CONFIG = {
  cloudName: 'YOUR_CLOUD_NAME', // Replace with your Cloudinary cloud name
  uploadPreset: 'ecommerce_unsigned', // Create this in Cloudinary settings
  folders: {
    products: 'stores/products',
    logos: 'stores/logos',
    banners: 'stores/banners',
    categories: 'stores/categories'
  }
};

/**
 * Upload image to Cloudinary
 * @param {File} file - Image file to upload
 * @param {string} folder - Folder to upload to
 * @param {Object} options - Additional options
 * @returns {Promise<Object>} Upload result with URLs
 */
async function uploadImage(file, folder = 'products', options = {}) {
  const {
    width = 800,
    quality = 'auto',
    format = 'auto'
  } = options;
  
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);
  formData.append('folder', CLOUDINARY_CONFIG.folders[folder] || folder);
  
  // Add transformation for optimization
  const transformation = `f_${format},q_${quality},w_${width}`;
  formData.append('transformation', transformation);
  
  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/image/upload`,
      {
        method: 'POST',
        body: formData
      }
    );
    
    const result = await response.json();
    
    if (result.error) {
      throw new Error(result.error.message);
    }
    
    return {
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
      thumbnail: generateThumbnailUrl(result.public_id),
      medium: generateMediumUrl(result.public_id),
      large: generateLargeUrl(result.public_id)
    };
  } catch (error) {
    console.error('Upload failed:', error);
    throw error;
  }
}

/**
 * Generate thumbnail URL
 * @param {string} publicId - Cloudinary public ID
 * @returns {string} Thumbnail URL
 */
function generateThumbnailUrl(publicId) {
  return `https://res.cloudinary.com/${CLOUDINARY_CONFIG.cloudName}/image/upload/w_300,h_300,c_fill/${publicId}`;
}

/**
 * Generate medium URL
 * @param {string} publicId - Cloudinary public ID
 * @returns {string} Medium URL
 */
function generateMediumUrl(publicId) {
  return `https://res.cloudinary.com/${CLOUDINARY_CONFIG.cloudName}/image/upload/w_600,h_600,c_limit/${publicId}`;
}

/**
 * Generate large URL
 * @param {string} publicId - Cloudinary public ID
 * @returns {string} Large URL
 */
function generateLargeUrl(publicId) {
  return `https://res.cloudinary.com/${CLOUDINARY_CONFIG.cloudName}/image/upload/w_1200,h_1200,c_limit/${publicId}`;
}

/**
 * Generate custom sized URL
 * @param {string} publicId - Cloudinary public ID
 * @param {number} width - Desired width
 * @param {number} height - Desired height
 * @param {string} crop - Crop mode: 'fill', 'limit', 'fit', etc.
 * @returns {string} Custom sized URL
 */
function getImageUrl(publicId, width = 800, height = 600, crop = 'limit') {
  return `https://res.cloudinary.com/${CLOUDINARY_CONFIG.cloudName}/image/upload/w_${width},h_${height},${crop}/${publicId}`;
}

/**
 * Delete image from Cloudinary (requires server-side implementation)
 * @param {string} publicId - Cloudinary public ID
 * @returns {Promise<boolean>} Success status
 */
async function deleteImage(publicId) {
  // Note: Deletion requires signed API calls from server
  // This is a placeholder for the client-side
  console.warn('Image deletion requires server-side implementation');
  return false;
}

/**
 * Create image upload input handler
 * @param {string} inputId - File input element ID
 * @param {string} previewId - Preview element ID
 * @param {Function} callback - Callback with upload result
 */
function setupImageUpload(inputId, previewId, callback) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  
  if (!input) return;
  
  input.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      utils.showToast('Please upload a valid image file (JPEG, PNG, GIF, or WebP)', 'error');
      return;
    }
    
    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      utils.showToast('Image size must be less than 10MB', 'error');
      return;
    }
    
    // Show preview
    if (preview) {
      const reader = new FileReader();
      reader.onload = (e) => {
        preview.src = e.target.result;
        preview.style.display = 'block';
      };
      reader.readAsDataURL(file);
    }
    
    try {
      utils.showLoading(true);
      const result = await uploadImage(file, 'products');
      utils.showLoading(false);
      
      if (callback) {
        callback(result);
      }
      
      utils.showToast('Image uploaded successfully', 'success');
    } catch (error) {
      utils.showLoading(false);
      utils.showToast('Failed to upload image', 'error');
    }
  });
}

/**
 * Create multiple image upload handler
 * @param {string} inputId - File input element ID
 * @param {string} containerId - Container for previews
 * @param {Function} callback - Callback with array of results
 */
function setupMultipleImageUpload(inputId, containerId, callback) {
  const input = document.getElementById(inputId);
  const container = document.getElementById(containerId);
  
  if (!input) return;
  
  let uploadedImages = [];
  
  input.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    // Validate files
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const maxSize = 10 * 1024 * 1024;
    
    for (const file of files) {
      if (!allowedTypes.includes(file.type)) {
        utils.showToast(`${file.name} is not a valid image file`, 'error');
        return;
      }
      if (file.size > maxSize) {
        utils.showToast(`${file.name} is too large (max 10MB)`, 'error');
        return;
      }
    }
    
    // Show previews
    if (container) {
      container.innerHTML = '';
      files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const div = document.createElement('div');
          div.className = 'relative inline-block mr-2 mb-2';
          div.innerHTML = `
            <img src="${e.target.result}" class="w-24 h-24 object-cover rounded-lg">
            <div class="absolute inset-0 bg-black bg-opacity-50 rounded-lg flex items-center justify-center">
              <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
            </div>
          `;
          container.appendChild(div);
        };
        reader.readAsDataURL(file);
      });
    }
    
    try {
      utils.showLoading(true);
      
      // Upload all files
      const results = await Promise.all(
        files.map(file => uploadImage(file, 'products'))
      );
      
      uploadedImages = [...uploadedImages, ...results];
      
      // Update previews
      if (container) {
        container.innerHTML = '';
        uploadedImages.forEach((img, index) => {
          const div = document.createElement('div');
          div.className = 'relative inline-block mr-2 mb-2';
          div.innerHTML = `
            <img src="${img.thumbnail}" class="w-24 h-24 object-cover rounded-lg">
            <button type="button" onclick="removeUploadedImage(${index}, '${containerId}', '${inputId}')" 
                    class="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full 
                           flex items-center justify-center hover:bg-red-600">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          `;
          container.appendChild(div);
        });
      }
      
      utils.showLoading(false);
      
      if (callback) {
        callback(uploadedImages);
      }
      
      utils.showToast(`${results.length} image(s) uploaded successfully`, 'success');
    } catch (error) {
      utils.showLoading(false);
      utils.showToast('Failed to upload images', 'error');
    }
  });
}

// Export Cloudinary functions
window.cloudinary = {
  uploadImage,
  getImageUrl,
  generateThumbnailUrl,
  generateMediumUrl,
  generateLargeUrl,
  deleteImage,
  setupImageUpload,
  setupMultipleImageUpload,
  config: CLOUDINARY_CONFIG
};