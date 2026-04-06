// LTK Shop - Enhanced Site JavaScript
// Performance optimized with debouncing, lazy loading, and smooth interactions

// ============================================
// UTILITY FUNCTIONS
// ============================================

// Debounce function for performance
window.debounce = function(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
};

// Throttle function for scroll events
window.throttle = function(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
};

// ============================================
// ANTIFORGERY TOKEN HELPERS
// ============================================

window.getRequestVerificationToken = function() {
    var tokenInput = document.querySelector('input[name="__RequestVerificationToken"]');
    if (tokenInput) return tokenInput.value;
    var form = document.getElementById('antiForgeryForm');
    if (form) {
        var inp = form.querySelector('input[name="__RequestVerificationToken"]');
        return inp ? inp.value : null;
    }
    return null;
};

window.fetchWithAntiforgery = async function(url, options) {
    options = options || {};
    options.headers = options.headers || {};
    var token = window.getRequestVerificationToken();
    if (token) options.headers['RequestVerificationToken'] = token;
    options.headers['X-Requested-With'] = options.headers['X-Requested-With'] || 'XMLHttpRequest';
    return fetch(url, options);
};

// ============================================
// FORM HELPERS
// ============================================

window.submitFormAjax = async function(form, targetSelector, onSuccess) {
    var fd = new FormData(form);
    var res = await window.fetchWithAntiforgery(form.action, { method: form.method || 'POST', body: fd });
    if (res.ok) {
        var html = await res.text();
        if (targetSelector) document.querySelector(targetSelector).innerHTML = html;
        if (onSuccess) onSuccess(html, res);
        return true;
    }
    return false;
};

window.focusFirstInvalid = function() {
    var field = document.querySelector('.input-validation-error');
    if (!field) {
        var span = document.querySelector('.field-validation-error, .text-danger');
        if (span) {
            var id = span.getAttribute('data-valmsg-for');
            if (id) {
                var el = document.getElementById(id) || document.querySelector('[name="'+id+'"]');
                if (el) { el.focus(); return; }
            }
            var next = span.parentElement && span.parentElement.querySelector('input,select,textarea');
            if (next) { next.focus(); return; }
        }
    } else {
        field.focus();
    }
};

// ============================================
// BOOTSTRAP TOOLTIPS
// ============================================

window.initTooltips = function(container) {
    try {
        var root = container ? (typeof container === 'string' ? document.querySelector(container) : container) : document;
        if (!root) return;
        var els = root.querySelectorAll('[data-bs-toggle="tooltip"]');
        els.forEach(function(el){
            if (!el._bs_tooltip) {
                el._bs_tooltip = new bootstrap.Tooltip(el);
            }
        });
    } catch (e) {
        console.error('initTooltips error', e);
    }
};

// ============================================
// IMAGE LAZY LOADING
// ============================================

window.initLazyImages = function() {
    const lazyImages = document.querySelectorAll('img[loading="lazy"]');
    
    if ('IntersectionObserver' in window) {
        const imageObserver = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.addEventListener('load', function() {
                        img.classList.add('loaded');
                    });
                    if (img.complete) img.classList.add('loaded');
                    imageObserver.unobserve(img);
                }
            });
        }, {
            rootMargin: '50px' // Start loading 50px before entering viewport
        });
        
        lazyImages.forEach(function(img) { 
            imageObserver.observe(img); 
        });
    } else {
        // Fallback for older browsers
        lazyImages.forEach(function(img) { 
            img.classList.add('loaded'); 
        });
    }
};

// ============================================
// MODAL OBSERVER
// ============================================

(function observeModal() {
    var modalContent = document.querySelector('#dialogModal .modal-content');
    if (!modalContent) return;
    var mo = new MutationObserver(function(mutations){
        mutations.forEach(function(m){
            if (m.addedNodes && m.addedNodes.length>0) {
                window.focusFirstInvalid && window.focusFirstInvalid();
                window.initTooltips && window.initTooltips(modalContent);
            }
        });
    });
    mo.observe(modalContent, { childList: true, subtree: true });
})();

// ============================================
// PRODUCT INTERACTIONS
// ============================================

document.addEventListener('DOMContentLoaded', function () {
    // Initialize tooltips
    window.initTooltips && window.initTooltips();
    
    // Initialize lazy images
    window.initLazyImages && window.initLazyImages();

    var container = document.getElementById('productTableContainer') || document.getElementById('homeFeatured');
    if (!container) return;

    container.addEventListener('click', async function (e) {
        // Pagination handler
        var pageLink = e.target.closest('a.page-link');
        if (pageLink && pageLink.dataset.page) {
            e.preventDefault();
            var page = pageLink.dataset.page;
            var form = document.getElementById('formSearch');
            if (form) {
                var inputPage = form.querySelector('input[name="Page"]');
                if (!inputPage) {
                    inputPage = document.createElement('input');
                    inputPage.type = 'hidden'; 
                    inputPage.name = 'Page'; 
                    form.appendChild(inputPage);
                }
                inputPage.value = page;
                window.submitFormAjax(form, '#productTableContainer', function(html){
                    window.focusFirstInvalid && window.focusFirstInvalid();
                    window.initTooltips && window.initTooltips('#productTableContainer');
                    window.initLazyImages && window.initLazyImages();
                    // Smooth scroll to top of products
                    container.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            } else {
                var params = new URLSearchParams(window.location.search);
                params.set('page', page);
                window.location.search = params.toString();
            }
            return;
        }

        // Add to cart handler
        var addBtn = e.target.closest('.btn-add-to-cart');
        if (addBtn) {
            e.preventDefault();
            var id = addBtn.getAttribute('data-product-id');
            if (!id) return;
            
            // Show loading state
            var originalHtml = addBtn.innerHTML;
            addBtn.disabled = true;
            addBtn.innerHTML = '<span class="loading-spinner"></span>';
            
            var url = '/Cart/Add';
            var fd = new FormData();
            fd.append('productId', id);
            fd.append('qty', '1');
            var token = window.getRequestVerificationToken();
            if (token) fd.append('__RequestVerificationToken', token);

            try {
                var res = await fetch(url, { 
                    method: 'POST', 
                    body: fd, 
                    headers: { 'X-Requested-With': 'XMLHttpRequest' } 
                });
                
                if (res.ok) {
                    var html = await res.text();
                    var cs = document.getElementById('cartSummary');
                    if (cs) cs.innerHTML = html;
                    
                    // Update cart badge in header
                    var headerCart = document.querySelector('.header-cart');
                    if (headerCart) {
                        var badge = headerCart.querySelector('.cart-badge');
                        var currentCount = parseInt(badge?.textContent || '0');
                        if (badge) {
                            badge.textContent = currentCount + 1;
                        } else {
                            badge = document.createElement('span');
                            badge.className = 'cart-badge';
                            badge.textContent = '1';
                            headerCart.appendChild(badge);
                        }
                    }
                    
                    showToast('success', 'Đã thêm vào giỏ hàng!');
                    
                    // Visual feedback
                    addBtn.innerHTML = '<i class="bi bi-check2"></i> Đã thêm';
                    setTimeout(function() {
                        addBtn.innerHTML = originalHtml;
                        addBtn.disabled = false;
                    }, 1500);
                } else {
                    showToast('error', 'Không thể thêm vào giỏ');
                    addBtn.innerHTML = originalHtml;
                    addBtn.disabled = false;
                }
            } catch (err) { 
                showToast('error', 'Lỗi: ' + err.message);
                addBtn.innerHTML = originalHtml;
                addBtn.disabled = false;
            }
            return;
        }
    });
});

// ============================================
// PERFORMANCE MONITORING (Development only)
// ============================================

if (window.location.hostname === 'localhost') {
    window.addEventListener('load', function() {
        if (window.performance && window.performance.timing) {
            const perfData = window.performance.timing;
            const pageLoadTime = perfData.loadEventEnd - perfData.navigationStart;
            console.log('⚡ Page Load Time:', (pageLoadTime / 1000).toFixed(2) + 's');
        }
    });
}
