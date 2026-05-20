const API_URL = "https://fakestoreapi.com/products";
let allProducts = [];
let cartCount = 0;
let productModal;

document.addEventListener("DOMContentLoaded", () => {
    if (typeof bootstrap !== 'undefined') {
        const modalElement = document.getElementById('productModal');
        if (modalElement) productModal = new bootstrap.Modal(modalElement);
    }
    
    fetchProducts();
    setupEventListeners();
});

function setupEventListeners() {
    // 1. Category Filtering
    const filterSelect = document.getElementById('category-filter');
    if (filterSelect) {
        filterSelect.addEventListener('change', (e) => {
            filterProducts(e.target.value);
        });
    }

    // 2. Theme Switching
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const selectedTheme = e.currentTarget.getAttribute('data-theme');
            changeTheme(selectedTheme);
        });
    });

    // 3. Product Cards Click Handler
    const container = document.getElementById('products-container');
    if (container) {
        container.addEventListener('click', (e) => {
            const viewBtn = e.target.closest('.view-details-btn');
            const buyBtn = e.target.closest('.buy-btn');

            if (viewBtn) {
                const id = parseInt(viewBtn.getAttribute('data-id'));
                viewDetails(id);
            }
            if (buyBtn) {
                const title = buyBtn.getAttribute('data-title');
                addToCart(title);
            }
        });
    }

    // 4. Modal Inner Add-To-Cart
    const modalBody = document.getElementById('modal-product-body');
    if (modalBody) {
        modalBody.addEventListener('click', (e) => {
            const modalBuyBtn = e.target.closest('.modal-add-btn');
            if (modalBuyBtn) {
                const title = modalBuyBtn.getAttribute('data-title');
                addToCart(title, true);
            }
        });
    }

    // 5. Checkout Prompt Layer with Numeric Enforcement
    const cartBtn = document.getElementById('cart-btn');
    if (cartBtn) {
        cartBtn.addEventListener('click', () => {
            const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
            const bgTheme = isDark ? '#16161a' : '#fff';
            const textTheme = isDark ? '#fff' : '#000';

            if (cartCount === 0) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Your Bag is Empty!',
                    text: 'Please add some products to your basket before checking out.',
                    background: bgTheme,
                    color: textTheme,
                    confirmButtonColor: '#0d6efd'
                });
            } else {
                Swal.fire({
                    title: 'Proceed to Checkout',
                    html: `
                        <p class="text-muted small">You have <b>${cartCount}</b> item(s) in your shopping basket.</p>
                        <input type="text" id="swal-address" class="swal2-input" placeholder="Enter Delivery Address..." style="width: 80%; font-size: 0.95rem;">
                        <input type="text" id="swal-phone" class="swal2-input" placeholder="Enter Phone Number (Digits only)..." style="width: 80%; font-size: 0.95rem;">
                    `,
                    background: bgTheme,
                    color: textTheme,
                    showCancelButton: true,
                    confirmButtonText: '<i class="fa-solid fa-truck-fast me-2"></i>Place Order',
                    confirmButtonColor: '#0d6efd',
                    cancelButtonColor: '#dc3545',
                    didOpen: () => {
                        // FIX: Strict block against non-numeric entries during keystrokes
                        const phoneInput = document.getElementById('swal-phone');
                        if (phoneInput) {
                            phoneInput.addEventListener('input', (e) => {
                                e.target.value = e.target.value.replace(/[^0-9]/g, '');
                            });
                        }
                    },
                    preConfirm: () => {
                        const address = document.getElementById('swal-address').value;
                        const phone = document.getElementById('swal-phone').value;
                        if (!address || !phone) {
                            Swal.showValidationMessage('Please fill out both address and phone metrics.');
                        }
                        return { address: address, phone: phone };
                    }
                }).then((result) => {
                    if (result.isConfirmed) {
                        Swal.fire({
                            icon: 'success',
                            title: 'Order Placed Successfully!',
                            text: `Your package will be routed to ${result.value.address} shortly.`,
                            background: bgTheme,
                            color: textTheme,
                            confirmButtonColor: '#28a745'
                        });
                        cartCount = 0;
                        document.getElementById('cart-count').innerText = cartCount;
                    }
                });
            }
        });
    }
}

// Core Functions
function changeTheme(theme) {
    const htmlTag = document.documentElement;
    const icon = document.getElementById('current-theme-icon');
    const text = document.getElementById('current-theme-text');
    
    htmlTag.setAttribute('data-bs-theme', theme);
    
    if (theme === 'dark') {
        if(icon) icon.className = "fa-solid fa-moon text-info";
        if(text) text.innerText = "Dark Mode";
    } else {
        if(icon) icon.className = "fa-solid fa-sun text-warning";
        if(text) text.innerText = "Light Mode";
    }
}

async function fetchProducts() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error("API connection failed");
        
        allProducts = await response.json();
        populateCategories(allProducts);
        renderProducts(allProducts);
    } catch (error) {
        console.error("Error:", error);
        document.getElementById('products-container').innerHTML = `
            <div class="col-12 text-center text-danger my-5">
                <i class="fa-solid fa-triangle-exclamation fa-3x mb-3"></i>
                <h4 class="fw-bold">Unable to sync repository</h4>
                <p class="text-muted">Please check your internet configuration and try refreshing.</p>
            </div>
        `;
    }
}

function populateCategories(products) {
    const filterSelect = document.getElementById('category-filter');
    if (!filterSelect) return;
    
    const categories = ['all', ...new Set(products.map(p => p.category))];
    filterSelect.innerHTML = categories.map(cat => `
        <option value="${cat}">${cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
    `).join('');
}

function renderProducts(productsList) {
    const container = document.getElementById('products-container');
    if (!container) return;
    
    if (productsList.length === 0) {
        container.innerHTML = `<div class="col-12 text-center text-muted my-5"><h5>No structural matches found.</h5></div>`;
        return;
    }

    container.innerHTML = productsList.map(product => `
        <div class="col-12 col-md-6 col-lg-4 col-xl-3">
            <div class="card product-card d-flex flex-column justify-content-between shadow-sm">
                <div>
                    <div class="card-img-container">
                        <img src="${product.image}" class="card-img-top" alt="${product.title}">
                    </div>
                    <div class="card-body">
                        <span class="badge bg-body-secondary text-primary border border-primary-subtle mb-2 text-uppercase" style="font-size: 0.65rem;">${product.category}</span>
                        <h5 class="card-title fw-bold text-line-clamp fs-6 mb-2" title="${product.title}">${product.title}</h5>
                        <div class="d-flex align-items-center">
                            <span class="text-warning me-2"><i class="fa-solid fa-star text-sm"></i> ${product.rating?.rate || '4.5'}</span>
                            <span class="text-muted small">(${product.rating?.count || '120'} reviews)</span>
                        </div>
                    </div>
                </div>
                <div class="card-footer bg-transparent border-0 pt-0 pb-3 px-3">
                    <div class="d-flex justify-content-between align-items-center mt-2">
                        <span class="fs-5 fw-bold text-primary">$${product.price.toFixed(2)}</span>
                        <div class="btn-group" role="group">
                            <button type="button" class="btn btn-sm btn-outline-secondary px-3 view-details-btn" data-id="${product.id}"><i class="fa-solid fa-eye"></i></button>
                            <button type="button" class="btn btn-sm btn-primary px-3 buy-btn" data-title="${product.title.replace(/'/g, "&apos;")}"><i class="fa-solid fa-cart-plus"></i> Buy</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function filterProducts(category) {
    if (category === 'all') {
        renderProducts(allProducts);
    } else {
        const filtered = allProducts.filter(p => p.category === category);
        renderProducts(filtered);
    }
}

function viewDetails(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;

    document.getElementById('modal-product-title').innerText = product.title;
    document.getElementById('modal-product-body').innerHTML = `
        <div class="row g-4">
            <div class="col-md-5 p-3 d-flex align-items-center justify-content-center border rounded-3 bg-white" style="height: 250px;">
                <img src="${product.image}" class="img-fluid" style="max-height: 100%; object-fit: contain;" alt="">
            </div>
            <div class="col-md-7 d-flex flex-column justify-content-between">
                <div>
                    <span class="badge bg-primary-subtle text-primary mb-2 text-uppercase">${product.category}</span>
                    <p class="text-muted small mb-3" style="line-height: 1.6;">${product.description}</p>
                </div>
                <div class="d-flex justify-content-between align-items-center border-top pt-3">
                    <h3 class="text-primary fw-bold m-0">$${product.price.toFixed(2)}</h3>
                    <button type="button" class="btn btn-primary px-4 modal-add-btn" data-title="${product.title.replace(/'/g, "&apos;")}"><i class="fa-solid fa-cart-plus me-2"></i>Add To Cart</button>
                </div>
            </div>
        </div>
    `;
    if (productModal) productModal.show();
}

function addToCart(title, close = false) {
    if (close && productModal) productModal.hide();
    
    cartCount++;
    const cartBadge = document.getElementById('cart-count');
    if (cartBadge) cartBadge.innerText = cartCount;

    const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
    if (typeof Swal !== 'undefined') {
        Swal.fire({
            icon: 'success',
            title: 'Cart Updated',
            text: `${title.substring(0, 30)}... added to basket.`,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2500,
            timerProgressBar: true,
            background: isDark ? '#16161a' : '#fff',
            color: isDark ? '#fff' : '#000',
            iconColor: '#0d6efd'
        });
    }
}