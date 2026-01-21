// API Configuration
const API_URL = 'http://localhost:3000/api';

// Get auth token
const getToken = () => localStorage.getItem('token');

// Get current user
const getUser = () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
};

// Check if user is authenticated
const isAuthenticated = () => !!getToken();

// Logout user
const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('cartCount');
    window.location.href = 'landing.html';
};

// Protect page (redirect to login if not authenticated)
const protectPage = () => {
    if (!isAuthenticated()) {
        const currentPage = window.location.pathname.split('/').pop();
        window.location.href = `login.html?redirect=${currentPage}`;
    }
};

// Protect all pages except login and register
const protectAllPages = () => {
    const currentPage = window.location.pathname.split('/').pop();
    const publicPages = ['login.html', 'register.html', 'landing.html'];
    
    if (!publicPages.includes(currentPage) && !isAuthenticated()) {
        window.location.href = `login.html?redirect=${currentPage}`;
    }
};

// API request helper
const apiRequest = async (endpoint, options = {}) => {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Request failed');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
};

// Authentication APIs
const authAPI = {
    login: async (email, password) => {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        return data;
    },

    register: async (email, password, name) => {
        const data = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ email, password, name })
        });
        
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        return data;
    }
};

// Products APIs
const productsAPI = {
    getAll: async (filters = {}) => {
        const params = new URLSearchParams(filters);
        return await apiRequest(`/products?${params}`);
    },

    getById: async (id) => {
        return await apiRequest(`/products/${id}`);
    }
};

// Cart APIs
const cartAPI = {
    get: async () => {
        return await apiRequest('/cart');
    },

    add: async (product_id, quantity = 1, size = null, color = null) => {
        return await apiRequest('/cart', {
            method: 'POST',
            body: JSON.stringify({ product_id, quantity, size, color })
        });
    },

    update: async (id, quantity) => {
        return await apiRequest(`/cart/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ quantity })
        });
    },

    remove: async (id) => {
        return await apiRequest(`/cart/${id}`, {
            method: 'DELETE'
        });
    },

    clear: async () => {
        return await apiRequest('/cart', {
            method: 'DELETE'
        });
    },

    getCount: async () => {
        const cart = await cartAPI.get();
        const count = cart.reduce((sum, item) => sum + item.quantity, 0);
        localStorage.setItem('cartCount', count);
        return count;
    }
};

// Orders APIs
const ordersAPI = {
    create: async (shipping_address, payment_method, items) => {
        return await apiRequest('/orders', {
            method: 'POST',
            body: JSON.stringify({ shipping_address, payment_method, items })
        });
    },

    getAll: async () => {
        return await apiRequest('/orders');
    },

    getById: async (id) => {
        return await apiRequest(`/orders/${id}`);
    }
};

// Wishlist APIs
const wishlistAPI = {
    get: async () => {
        return await apiRequest('/wishlist');
    },

    add: async (product_id) => {
        return await apiRequest('/wishlist', {
            method: 'POST',
            body: JSON.stringify({ product_id })
        });
    },

    remove: async (product_id) => {
        return await apiRequest(`/wishlist/${product_id}`, {
            method: 'DELETE'
        });
    }
};

// UI Helper Functions
const showError = (message, elementId = 'errorMessage') => {
    const errorDiv = document.getElementById(elementId);
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.classList.remove('hidden');
        setTimeout(() => errorDiv.classList.add('hidden'), 5000);
    }
};

const showSuccess = (message, elementId = 'successMessage') => {
    const successDiv = document.getElementById(elementId);
    if (successDiv) {
        successDiv.textContent = message;
        successDiv.classList.remove('hidden');
        setTimeout(() => successDiv.classList.add('hidden'), 3000);
    }
};

// Update cart count in header
const updateCartCount = async () => {
    if (!isAuthenticated()) return;
    
    try {
        const count = await cartAPI.getCount();
        const cartBadge = document.querySelector('.cart-count');
        if (cartBadge) {
            cartBadge.textContent = count;
            cartBadge.style.display = count > 0 ? 'flex' : 'none';
        }
    } catch (error) {
        console.error('Error updating cart count:', error);
    }
};

// Format currency
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
};

// Format date
const formatDate = (dateString) => {
    return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    }).format(new Date(dateString));
};

// Update user UI (header)
const updateUserUI = () => {
    const user = getUser();
    const loginBtn = document.getElementById('loginBtn');
    const userMenu = document.getElementById('userMenu');
    const userName = document.getElementById('userName');

    if (user && loginBtn && userMenu) {
        loginBtn.classList.add('hidden');
        userMenu.classList.remove('hidden');
        if (userName) userName.textContent = user.name || user.email;
    }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    updateUserUI();
    if (isAuthenticated()) {
        updateCartCount();
    }
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        authAPI,
        productsAPI,
        cartAPI,
        ordersAPI,
        wishlistAPI,
        getUser,
        isAuthenticated,
        protectPage,
        protectAllPages,
        logout,
        showError,
        showSuccess,
        updateCartCount,
        formatCurrency,
        formatDate
    };
}