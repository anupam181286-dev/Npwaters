// ==========================================================================
// NP WATERS - CORE WEB ENGINE (ZOMATO-STYLE MULTI-PORTAL SYNC SIMULATION)
// ==========================================================================

// 1. Localized Ajmer Branches Delivery Estimations
const AJMER_BRANCHES = {
    'Vaishali Nagar': { time: '25-30 mins', active: true },
    'Ana Sagar': { time: '30-35 mins', active: true },
    'Shastri Nagar': { time: '35-40 mins', active: true },
    'Ramganj': { time: '40-45 mins', active: true },
    'Pancholi Vihar': { time: '30-40 mins', active: true }
};

// 2. Central Application Database State (Shared across Customer, Admin, Rider)
let state = {
    orders: [], // Array of { id, name, phone, address, branch, items: [], subtotal, deliveryOption, scheduleTime, status, riderId }
    riders: [
        { id: 'rider-1', name: 'Rajesh Sharma', status: 'Idle', phone: '9414088111', pin: '1111', desc: 'Vaishali Nagar Branch' },
        { id: 'rider-2', name: 'Amit Verma', status: 'Idle', phone: '9414088222', pin: '2222', desc: 'Ana Sagar Branch' },
        { id: 'rider-3', name: 'Suresh Kumar', status: 'Idle', phone: '9414088333', pin: '3333', desc: 'Ramganj Branch' }
    ],
    products: [
        { id: 'prod-20l', name: 'NP Premium 20L Jar', size: '20 Litres (Large Jar)', desc: 'Fully sanitized, highly durable premium water jar with double-sealed cap for perfect daily usage at home and office.', price: 50, img: 'assets/jar.png', badge: 'Daily Standard' },
        { id: 'prod-alkaline', name: 'Alkaline 1L Bottle', size: 'pH 8.5+ Mineral Enriched', desc: 'Advanced ionization infused with essential health minerals (calcium, magnesium). Active hydration that fuels performance.', price: 40, img: 'assets/alkaline.png', badge: 'Best Seller' },
        { id: 'prod-carton', name: '200mL Carton Box', size: 'Pack of 24 Mini Bottles', desc: 'Hygienic 200mL drinking bottles carton, ideal for catering, boardrooms, parties, and guest hospitalities.', price: 180, img: 'assets/carton.png', badge: 'Events Special' },
        { id: 'prod-dispenser', name: 'Premium Water Dispenser', size: 'Tabletop hot/cold dispenser', desc: 'Sleek corporate tabletop water dispenser, compatible with standard 20L jars. Includes thermal heating and rapid cooling.', price: 1500, img: 'assets/jar.png', badge: 'Daily Office Utility' },
        { id: 'prod-package', name: 'Monthly Office Package', size: 'Monthly 20 Jars + Dispenser', desc: 'Comprehensive monthly package for banks and offices. Includes 20 jars of standard 20L water and a dispenser unit rental.', price: 1200, img: 'assets/jar.png', badge: 'Corporate Package' }
    ],
    companyInfo: {
        phone: '7820809988',
        desc: 'NP Waters Ajmer branch is the leading supplier of pure mineral water, alkaline water bottles, and 20L jars for daily supplies in offices and banks.'
    },
    mediaGallery: [
        { type: 'image', url: 'assets/hero.png', caption: 'Purity Delivered To Your Doorstep' }
    ],
    activeRiderId: 'rider-1',
    activeView: 'customer',
    adminLoggedIn: false,
    riderLoggedIn: false
};

// 3. Dynamic Products Database Proxy (Redirects references of PRODUCTS_DB to state.products)
const PRODUCTS_DB = new Proxy({}, {
    get(target, prop) {
        return state.products.find(p => p.id === prop) || { id: prop, name: prop, price: 0, img: '', size: '', badge: '', desc: '' };
    }
});

// Shopping Cart (Local memory, resets on placement)
let cart = []; 
let currentSelectedBranch = '';
let currentStep = 1;

// ==========================================================================
// STATE SYNCHRONIZATION AND LOAD MECHANICS
// ==========================================================================
function loadStateFromStorage() {
    const savedState = localStorage.getItem('np_waters_state');
    if (savedState) {
        state = JSON.parse(savedState);
        // Safely seed properties if missing in older cached databases
        if (state.adminLoggedIn === undefined) state.adminLoggedIn = false;
        if (state.riderLoggedIn === undefined) state.riderLoggedIn = false;
        if (!state.products) {
            state.products = [
                { id: 'prod-20l', name: 'NP Premium 20L Jar', size: '20 Litres (Large Jar)', desc: 'Fully sanitized, highly durable premium water jar with double-sealed cap for perfect daily usage at home and office.', price: 50, img: 'assets/jar.png', badge: 'Daily Standard' },
                { id: 'prod-alkaline', name: 'Alkaline 1L Bottle', size: 'pH 8.5+ Mineral Enriched', desc: 'Advanced ionization infused with essential health minerals (calcium, magnesium). Active hydration that fuels performance.', price: 40, img: 'assets/alkaline.png', badge: 'Best Seller' },
                { id: 'prod-carton', name: '200mL Carton Box', size: 'Pack of 24 Mini Bottles', desc: 'Hygienic 200mL drinking bottles carton, ideal for catering, boardrooms, parties, and guest hospitalities.', price: 180, img: 'assets/carton.png', badge: 'Events Special' },
                { id: 'prod-dispenser', name: 'Premium Water Dispenser', size: 'Tabletop hot/cold dispenser', desc: 'Sleek corporate tabletop water dispenser, compatible with standard 20L jars. Includes thermal heating and rapid cooling.', price: 1500, img: 'assets/jar.png', badge: 'Daily Office Utility' },
                { id: 'prod-package', name: 'Monthly Office Package', size: 'Monthly 20 Jars + Dispenser', desc: 'Comprehensive monthly package for banks and offices. Includes 20 jars of standard 20L water and a dispenser unit rental.', price: 1200, img: 'assets/jar.png', badge: 'Corporate Package' }
            ];
        }
        if (!state.companyInfo) {
            state.companyInfo = {
                phone: '7820809988',
                desc: 'NP Waters Ajmer branch is the leading supplier of pure mineral water, alkaline water bottles, and 20L jars for daily supplies in offices and banks.'
            };
        }
        if (!state.mediaGallery) {
            state.mediaGallery = [
                { type: 'image', url: 'assets/hero.png', caption: 'Purity Delivered To Your Doorstep' }
            ];
        }
        // Sync rider keys
        state.riders.forEach(r => {
            if (!r.pin) {
                if (r.id === 'rider-1') r.pin = '1111';
                else if (r.id === 'rider-2') r.pin = '2222';
                else if (r.id === 'rider-3') r.pin = '3333';
                else r.pin = '0000';
            }
            if (!r.desc) {
                r.desc = 'Ajmer Fleet';
            }
        });
    } else {
        saveStateToStorage(); // Save default seed state
    }
}

function saveStateToStorage() {
    localStorage.setItem('np_waters_state', JSON.stringify(state));
}

// Global UI Redraw Coordinator
function syncState() {
    saveStateToStorage();
    
    // Trigger redraws for all portals
    renderCart();
    renderCustomerTracker();
    renderAdminConsole();
    renderRiderApp();
    renderCustomerProducts();
    renderCustomerGallery();
    
    // Admin Sub-Tab lists rendering
    renderAdminProducts();
    renderAdminRiders();
    renderAdminGallery();
    renderManualProducts();

    // Update company contact number labels across customer front-end
    const phoneVal = (state.companyInfo && state.companyInfo.phone) || '7820809988';
    const heroPhone = document.getElementById('hero-phone-display');
    if (heroPhone) heroPhone.textContent = '+91 ' + phoneVal.replace(/(\d{5})(\d{5})/, '$1 $2');
    const adminHotline = document.getElementById('admin-hotline-display');
    if (adminHotline) adminHotline.textContent = phoneVal;
    
    const hotlineDisplays = document.querySelectorAll('.hotline-number-display');
    hotlineDisplays.forEach(el => {
        el.textContent = phoneVal.replace(/(\d{5})(\d{5})/, '$1 $2');
    });
}

// CROSS-TAB SYNC EVENT LISTENER
// If the user has multiple windows open (Customer view on left, Admin on right), 
// this storage listener syncs them instantly without manual reload!
window.addEventListener('storage', (e) => {
    if (e.key === 'np_waters_state') {
        state = JSON.parse(e.newValue);
        
        // Redraw views instantly
        renderCart();
        renderCustomerTracker();
        renderAdminConsole();
        renderRiderApp();
        renderCustomerProducts();
        renderCustomerGallery();
        renderAdminProducts();
        renderAdminRiders();
        renderAdminGallery();
        renderManualProducts();
    }
});


// ==========================================================================
// SCROLL EVENTS & NAVIGATION TOGGLES
// ==========================================================================
window.addEventListener('scroll', () => {
    const header = document.getElementById('main-header');
    if (!header) return;
    if (window.scrollY > 50) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
});

// Mobile menu toggle
const menuToggleBtn = document.getElementById('menu-toggle-btn');
const navMenu = document.getElementById('nav-menu');

if (menuToggleBtn && navMenu) {
    menuToggleBtn.addEventListener('click', () => {
        navMenu.classList.toggle('active');
        const icon = menuToggleBtn.querySelector('i');
        if (navMenu.classList.contains('active')) {
            icon.className = 'bi bi-x-lg';
        } else {
            icon.className = 'bi bi-list';
        }
    });
}

// Close menu when clicking nav links
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        if (navMenu) {
            navMenu.classList.remove('active');
            menuToggleBtn.querySelector('i').className = 'bi bi-list';
        }
    });
});


// Bulletproof image fallback mapping for mobile/PWA deployment (Unsplash optimized CDN URLs)
function getFallbackImage(url) {
    if (!url) return 'https://images.unsplash.com/photo-1548839130-3fd2e29128fd?auto=format&fit=crop&w=600&q=80';
    const lower = url.toLowerCase();
    if (lower.includes('alkaline')) {
        return 'https://images.unsplash.com/photo-1608889175123-8ec330b86f84?auto=format&fit=crop&w=600&q=80';
    } else if (lower.includes('carton')) {
        return 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80';
    } else if (lower.includes('dispenser') || lower.includes('cooler')) {
        return 'https://images.unsplash.com/photo-1585822310626-c612762a49f1?auto=format&fit=crop&w=600&q=80';
    } else if (lower.includes('package')) {
        return 'https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=600&q=80';
    }
    // Default to premium 20L Water Jar splash fallback
    return 'https://images.unsplash.com/photo-1548839130-3fd2e29128fd?auto=format&fit=crop&w=600&q=80';
}

// ==========================================================================
// DYNAMIC STOREFRONT & MEDIA GENERATION WIDGETS
// ==========================================================================
function renderCustomerProducts() {
    const grid = document.getElementById('customer-products-grid');
    if (!grid) return;

    if (!state.products || state.products.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-muted);">
                <i class="bi bi-info-circle" style="font-size: 32px; display: block; margin-bottom: 10px;"></i>
                No products are currently published. Admin can add products in the Admin Console.
            </div>
        `;
        return;
    }

    let html = '';
    state.products.forEach(prod => {
        const imgUrl = prod.img || 'assets/jar.png';
        const badgeHtml = prod.badge ? `<span class="product-badge">${prod.badge}</span>` : '';
        const blurStyle = prod.id === 'prod-alkaline' 
            ? 'background: radial-gradient(circle, var(--alkaline-glow) 0%, rgba(7,11,25,0) 70%);'
            : '';

        html += `
            <article class="product-card" id="card-${prod.id}">
                ${badgeHtml}
                <div class="product-img-wrapper">
                    <div class="product-card-blur" style="${blurStyle}"></div>
                    <img src="${imgUrl}" onerror="this.onerror=null; this.src=getFallbackImage('${imgUrl}');" alt="${prod.name}" class="product-img">
                </div>
                <div class="product-info">
                    <h3 class="product-title">${prod.name}</h3>
                    <div class="product-size">
                        <i class="bi bi-tag-fill"></i> ${prod.size || 'Standard Size'}
                    </div>
                    <p class="product-desc">${prod.desc || ''}</p>
                    <div class="product-action-row">
                        <div class="product-price">
                            <span class="currency">₹</span>
                            <span class="amount">${prod.price}</span>
                            <span class="unit">/ unit</span>
                        </div>
                        <button class="btn-add-cart" onclick="addToCart('${prod.id}')" aria-label="Add ${prod.name} to Cart">
                            <i class="bi bi-plus-lg"></i>
                        </button>
                    </div>
                </div>
            </article>
        `;
    });
    grid.innerHTML = html;
}

function renderCustomerGallery() {
    const grid = document.getElementById('customer-gallery-grid');
    if (!grid) return;

    if (!state.mediaGallery || state.mediaGallery.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-muted);">
                No media showcase items added yet. Admin can upload media links in the Admin Console.
            </div>
        `;
        return;
    }

    let html = '';
    state.mediaGallery.forEach((item, index) => {
        const caption = item.caption || 'NP Waters Ajmer';
        if (item.type === 'video') {
            html += `
                <div class="gallery-item video-item">
                    <div class="media-container" style="position: relative; padding-bottom: 56.25%; height: 0; overflow: hidden; border-radius: 12px; background: #000;">
                        <iframe src="${item.url}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: 0;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
                    </div>
                    <div class="gallery-caption" style="margin-top: 8px; text-align: center; color: var(--text-silver); font-size: 13px;">${caption}</div>
                </div>
            `;
        } else {
            html += `
                <div class="gallery-item" style="display: flex; flex-direction: column;">
                    <img src="${item.url}" onerror="this.onerror=null; this.src=getFallbackImage('${item.url}');" alt="${caption}" style="width: 100%; border-radius: 12px; height: 200px; object-fit: cover;">
                    <div class="gallery-caption" style="margin-top: 8px; text-align: center; color: var(--text-silver); font-size: 13px;">${caption}</div>
                </div>
            `;
        }
    });
    grid.innerHTML = html;
}

// Call Now Popup Window Controls
function openCallPopup() {
    const modal = document.getElementById('call-modal-overlay');
    const numLabel = document.getElementById('call-number-label');
    const descLabel = document.getElementById('call-desc-label');
    const directBtn = document.getElementById('direct-call-btn');

    if (modal) {
        const phoneVal = (state.companyInfo && state.companyInfo.phone) || '7820809988';
        const descVal = (state.companyInfo && state.companyInfo.desc) || 'NP Waters Ajmer branch is the leading supplier of pure mineral water, alkaline water bottles, and 20L jars for daily supplies in offices and banks.';

        if (numLabel) numLabel.textContent = '+91 ' + phoneVal.replace(/(\d{5})(\d{5})/, '$1 $2');
        if (descLabel) descLabel.textContent = descVal;
        if (directBtn) {
            directBtn.href = 'tel:+91' + phoneVal;
        }

        modal.classList.add('active');
    }
}

function closeCallPopup() {
    const modal = document.getElementById('call-modal-overlay');
    if (modal) modal.classList.remove('active');
}

// Staff Access Portal Modal controls
function openStaffPortalModal(e) {
    if (e) e.preventDefault();
    const modal = document.getElementById('staff-portal-modal');
    if (modal) modal.classList.add('active');
}

function closeStaffPortalModal() {
    const modal = document.getElementById('staff-portal-modal');
    if (modal) modal.classList.remove('active');
}

function accessStaffPortal(portal) {
    closeStaffPortalModal();
    switchPortalView(portal);
}

// ==========================================================================
// PORTAL SWAP CONTROLLER (CUSTOMER / ADMIN / RIDER)
// ==========================================================================
function switchPortalView(portalName) {
    state.activeView = portalName;
    
    // Toggle body simulation-active class so top simulation control bar is hidden on storefront
    if (portalName === 'customer') {
        document.body.classList.remove('simulation-active');
    } else {
        document.body.classList.add('simulation-active');
    }
    
    // Update simulation header buttons
    const btn = document.getElementById(`btn-view-${portalName}`);
    if (btn) {
        document.querySelectorAll('.sim-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        btn.classList.add('active');
    }

    // Toggle viewport blocks
    document.querySelectorAll('.portal-view').forEach(view => {
        view.classList.remove('active-view');
    });

    const targetView = document.getElementById(`view-${portalName}`);
    if (targetView) {
        targetView.classList.add('active-view');
    }
    
    // Smooth scroll offset to top
    window.scrollTo(0, 0);

    // Initial sync redraw
    syncState();
}


// ==========================================================================
// CUSTOMER PORTAL - E-COMMERCE CART ENGINE
// ==========================================================================
function toggleCart(isOpen) {
    const overlay = document.getElementById('cart-overlay');
    const drawer = document.getElementById('cart-drawer');
    if (isOpen) {
        overlay.classList.add('active');
        drawer.classList.add('active');
    } else {
        overlay.classList.remove('active');
        drawer.classList.remove('active');
    }
}

// Bind navbar cart button click
const cartOpenBtn = document.getElementById('open-cart-btn');
if (cartOpenBtn) {
    cartOpenBtn.addEventListener('click', () => toggleCart(true));
}

function addToCart(productId) {
    const existingIndex = cart.findIndex(item => item.id === productId);
    if (existingIndex > -1) {
        cart[existingIndex].quantity += 1;
    } else {
        cart.push({ id: productId, quantity: 1 });
    }
    
    // Aesthetic elastic bounce effect on cart button and badge
    const badge = document.getElementById('cart-count');
    const cartBtn = document.getElementById('open-cart-btn');
    if (badge) {
        badge.style.transform = 'scale(1.4)';
        setTimeout(() => badge.style.transform = 'scale(1)', 300);
    }
    if (cartBtn) {
        cartBtn.classList.remove('added-shake');
        void cartBtn.offsetWidth; // Reflow to restart animation
        cartBtn.classList.add('added-shake');
        setTimeout(() => cartBtn.classList.remove('added-shake'), 600);
    }

    syncState();
}

function addToCartAndOpen(productId) {
    addToCart(productId);
    toggleCart(true);
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    syncState();
}

function updateQty(productId, delta) {
    const itemIndex = cart.findIndex(item => item.id === productId);
    if (itemIndex > -1) {
        cart[itemIndex].quantity += delta;
        if (cart[itemIndex].quantity < 1) {
            cart.splice(itemIndex, 1);
        }
    }
    syncState();
}

function renderCart() {
    const cartContainer = document.getElementById('cart-items');
    const totalCountBadge = document.getElementById('cart-count');
    const subtotalText = document.getElementById('cart-subtotal');
    const totalText = document.getElementById('cart-total');
    
    if (!cartContainer) return;

    if (cart.length === 0) {
        cartContainer.innerHTML = `
            <div class="cart-empty">
                <i class="bi bi-cart-x"></i>
                <p>Your delivery cart is empty.</p>
                <button class="btn-outline" onclick="toggleCart(false)" style="margin-top: 10px;">Browse Products</button>
            </div>
        `;
        if (totalCountBadge) totalCountBadge.textContent = 0;
        if (subtotalText) subtotalText.textContent = '₹0';
        if (totalText) totalText.textContent = '₹0';
        document.getElementById('checkout-btn').disabled = true;
        document.getElementById('checkout-btn').style.opacity = '0.5';
        return;
    }

    document.getElementById('checkout-btn').disabled = false;
    document.getElementById('checkout-btn').style.opacity = '1';
    
    let subtotal = 0;
    let itemsHtml = '';
    let totalItemsCount = 0;

    cart.forEach(item => {
        const prod = PRODUCTS_DB[item.id];
        const lineTotal = prod.price * item.quantity;
        subtotal += lineTotal;
        totalItemsCount += item.quantity;

        itemsHtml += `
            <div class="cart-item">
                <img src="${prod.img}" alt="${prod.name}" class="cart-item-img">
                <div class="cart-item-info">
                    <h4 class="cart-item-title">${prod.name}</h4>
                    <div class="cart-item-price">₹${prod.price} <span style="font-size:12px; color:var(--text-muted);">x ${item.quantity}</span></div>
                    <div class="cart-item-controls">
                        <button class="cart-qty-btn" onclick="updateQty('${item.id}', -1)" aria-label="Decrease"><i class="bi bi-dash"></i></button>
                        <span class="cart-item-qty">${item.quantity}</span>
                        <button class="cart-qty-btn" onclick="updateQty('${item.id}', 1)" aria-label="Increase"><i class="bi bi-plus"></i></button>
                    </div>
                </div>
                <button class="btn-remove-item" onclick="removeFromCart('${item.id}')" aria-label="Remove">
                    <i class="bi bi-trash3"></i>
                </button>
            </div>
        `;
    });

    cartContainer.innerHTML = itemsHtml;
    if (totalCountBadge) totalCountBadge.textContent = totalItemsCount;
    if (subtotalText) subtotalText.textContent = `₹${subtotal}`;
    if (totalText) totalText.textContent = `₹${subtotal}`;
}


// ==========================================================================
// CUSTOMER PORTAL - BRANCH SELECTIONS
// ==========================================================================
function updateSelectedBranch(branchName) {
    currentSelectedBranch = branchName;
    
    // Sync select element
    const select = document.getElementById('branch-selector');
    if (select && select.value !== branchName) {
        select.value = branchName;
    }

    // Sync active state in the checkout form branch select too
    const formSelect = document.getElementById('cust-branch');
    if (formSelect) {
        formSelect.value = branchName;
    }

    // Sync UI branch chips
    document.querySelectorAll('.branch-chip').forEach(chip => {
        if (chip.textContent.trim().toLowerCase().includes(branchName.toLowerCase().slice(0, 8))) {
            chip.classList.add('active');
        } else {
            chip.classList.remove('active');
        }
    });

    // Update active badge in navbar
    const navBadge = document.getElementById('active-branch-badge');
    if (navBadge) {
        navBadge.textContent = `${branchName} branch`;
        navBadge.style.color = 'var(--primary)';
        navBadge.style.borderColor = 'var(--primary)';
    }

    // Update delivery estimation card widget
    const infoPanel = document.getElementById('branch-delivery-info');
    const branchNameLabel = document.getElementById('branch-delivery-name');
    const timeLabel = document.getElementById('branch-delivery-time');

    if (infoPanel && AJMER_BRANCHES[branchName]) {
        branchNameLabel.textContent = `${branchName} Branch`;
        timeLabel.textContent = AJMER_BRANCHES[branchName].time;
        infoPanel.classList.add('active');
    } else if (infoPanel) {
        infoPanel.classList.remove('active');
    }
}

function selectBranchChip(branchName) {
    updateSelectedBranch(branchName);
}


// ==========================================================================
// CUSTOMER PORTAL - CHECKOUT WIZARD DIALOG
// ==========================================================================
function openCheckoutModal() {
    if (cart.length === 0) return;
    
    if (currentSelectedBranch) {
        const formSelect = document.getElementById('cust-branch');
        if (formSelect) formSelect.value = currentSelectedBranch;
    }

    // Reset steps
    goToStep(1);
    
    toggleCart(false);
    document.getElementById('checkout-modal-overlay').classList.add('active');
}

function closeCheckoutModal() {
    document.getElementById('checkout-modal-overlay').classList.remove('active');
}

function toggleScheduleDate(option) {
    const dateGroup = document.getElementById('scheduled-date-group');
    if (!dateGroup) return;
    if (option === 'scheduled') {
        dateGroup.style.display = 'block';
        document.getElementById('scheduled-time').required = true;
    } else {
        dateGroup.style.display = 'none';
        document.getElementById('scheduled-time').required = false;
    }
}

function goToStep(step) {
    currentStep = step;
    
    const wizardLine = document.getElementById('wizard-line');
    const steps = [1, 2, 3];
    
    steps.forEach(s => {
        const stepNumEl = document.getElementById(`w-s-${s}`);
        if (!stepNumEl) return;
        if (s < step) {
            stepNumEl.className = 'w-step completed';
        } else if (s === step) {
            stepNumEl.className = 'w-step active';
        } else {
            stepNumEl.className = 'w-step';
        }
    });

    // Update progress indicator width
    if (wizardLine) {
        if (step === 1) wizardLine.style.width = '0%';
        if (step === 2) wizardLine.style.width = '50%';
        if (step === 3) wizardLine.style.width = '100%';
    }

    // Toggle active form block
    document.querySelectorAll('.form-section').forEach((section, idx) => {
        if (idx + 1 === step) {
            section.classList.add('active');
        } else {
            section.classList.remove('active');
        }
    });

    const prevBtn = document.getElementById('prev-step-btn');
    const nextBtn = document.getElementById('next-step-btn');

    if (step === 1) {
        if (prevBtn) prevBtn.style.visibility = 'hidden';
        if (nextBtn) {
            nextBtn.innerHTML = 'Continue <i class="bi bi-arrow-right"></i>';
            nextBtn.style.display = 'inline-flex';
        }
        document.getElementById('success-screen').style.display = 'none';
    } else if (step === 2) {
        if (prevBtn) prevBtn.style.visibility = 'visible';
        if (nextBtn) {
            nextBtn.innerHTML = 'Compile Invoice <i class="bi bi-file-earmark-ruled"></i>';
            nextBtn.style.display = 'inline-flex';
        }
        document.getElementById('success-screen').style.display = 'none';
    } else if (step === 3) {
        if (prevBtn) prevBtn.style.visibility = 'visible';
        if (nextBtn) nextBtn.style.display = 'none'; // Hides to show WhatsApp action only
        document.getElementById('success-screen').style.display = 'block';
        
        buildInvoiceReview();
        compileWhatsAppLink();
    }
}

function wizardNext() {
    if (currentStep === 1) {
        const name = document.getElementById('cust-name').value.trim();
        const phone = document.getElementById('cust-phone').value.trim();
        const branch = document.getElementById('cust-branch').value;

        if (!name || !phone || !branch) {
            alert('Please complete all contact and branch selection details.');
            return;
        }
        if (!/^[0-9]{10}$/.test(phone)) {
            alert('Please enter a valid 10-digit mobile number.');
            return;
        }

        if (!state.customerVerified) {
            alert('Security Verification Required: Please send and verify your Mobile number with the OTP code (4812).');
            return;
        }

        currentSelectedBranch = branch;
        goToStep(2);
    } else if (currentStep === 2) {
        const address = document.getElementById('cust-address').value.trim();
        const schedOption = document.getElementById('delivery-schedule').value;
        const schedTime = document.getElementById('scheduled-time').value;

        if (!address) {
            alert('Please provide your complete doorstep delivery address in Ajmer.');
            return;
        }
        if (schedOption === 'scheduled' && !schedTime) {
            alert('Please select a valid date & time for delivery scheduling.');
            return;
        }

        goToStep(3);
    }
}

function wizardPrev() {
    if (currentStep > 1) {
        goToStep(currentStep - 1);
    }
}

function buildInvoiceReview() {
    const invoiceContainer = document.getElementById('invoice-review-items');
    const grandtotalText = document.getElementById('invoice-review-grandtotal');
    
    if (!invoiceContainer) return;

    let total = 0;
    let reviewHtml = '';

    cart.forEach(item => {
        const prod = PRODUCTS_DB[item.id];
        const sub = prod.price * item.quantity;
        total += sub;

        reviewHtml += `
            <div class="review-row">
                <span><strong>${prod.name}</strong></span>
                <span>${item.quantity} x ₹${prod.price}</span>
                <span>₹${sub}</span>
            </div>
        `;
    });

    invoiceContainer.innerHTML = reviewHtml;
    if (grandtotalText) grandtotalText.textContent = `₹${total}`;
}

function compileWhatsAppLink() {
    const name = document.getElementById('cust-name').value;
    const phone = document.getElementById('cust-phone').value;
    const branch = document.getElementById('cust-branch').value;
    const address = document.getElementById('cust-address').value;
    const schedOption = document.getElementById('delivery-schedule').value;
    const schedTime = document.getElementById('scheduled-time').value;
    
    let deliveryType = "Immediate Delivery (Under 45 mins)";
    if (schedOption === 'scheduled') {
        const d = new Date(schedTime);
        deliveryType = `Scheduled for: ${d.toLocaleDateString()} @ ${d.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
    }

    const randomId = Math.floor(100000 + Math.random() * 900000);
    document.getElementById('simulated-order-id').textContent = `Order ID: NP-${randomId}-AJM`;
    document.getElementById('simulated-order-id').setAttribute('data-id-num', randomId);

    // Formats clean WhatsApp order details text matching local hotline
    let msg = `*NP WATERS - AJMER WATER DELIVERY*\n`;
    msg += `--------------------------------------\n`;
    msg += `*Order ID:* NP-${randomId}-AJM\n`;
    msg += `*Customer:* ${name}\n`;
    msg += `*Phone:* ${phone}\n`;
    msg += `*Ajmer Branch:* ${branch} Branch\n`;
    msg += `*Address:* ${address}\n`;
    msg += `*Delivery Schedule:* ${deliveryType}\n\n`;
    msg += `*ITEMS ORDERED:*\n`;

    let total = 0;
    cart.forEach(item => {
        const prod = PRODUCTS_DB[item.id];
        const sub = prod.price * item.quantity;
        total += sub;
        msg += `- ${prod.name} [Qty: ${item.quantity}] -> ₹${sub}\n`;
    });

    msg += `--------------------------------------\n`;
    msg += `*Total Amount:* ₹${total} (Doorstep COD)\n`;
    msg += `--------------------------------------\n`;
    msg += `Please confirm my doorstep water jar order. Thank you!`;

    const encodedText = encodeURIComponent(msg);
    const waNumber = "917820809988"; // Official NP Waters number requested by the user
    const finalUrl = `https://wa.me/${waNumber}?text=${encodedText}`;
    
    document.getElementById('send-whatsapp-link').href = finalUrl;
}

// ZOMATO-STYLE: COMPILES ORDER STATE DATA RECORD AFTER CONFIRMATION
function handleFormCheckoutComplete() {
    const name = document.getElementById('cust-name').value;
    const phone = document.getElementById('cust-phone').value;
    const branch = document.getElementById('cust-branch').value;
    const address = document.getElementById('cust-address').value;
    const schedOption = document.getElementById('delivery-schedule').value;
    const schedTime = document.getElementById('scheduled-time').value;
    const orderIdNum = document.getElementById('simulated-order-id').getAttribute('data-id-num');

    let schedDisplay = "Immediate (Under 45m)";
    if (schedOption === 'scheduled') {
        const d = new Date(schedTime);
        schedDisplay = `${d.toLocaleDateString()} @ ${d.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
    }

    // Assemble cart item descriptors
    let orderItems = [];
    let subtotal = 0;
    cart.forEach(item => {
        const prod = PRODUCTS_DB[item.id];
        subtotal += prod.price * item.quantity;
        orderItems.push({
            id: item.id,
            name: prod.name,
            price: prod.price,
            quantity: item.quantity
        });
    });

    // 1. Build New Order Database Row
    const newOrder = {
        id: `NP-${orderIdNum}-AJM`,
        name: name,
        phone: phone,
        branch: branch,
        address: address,
        schedule: schedDisplay,
        items: orderItems,
        total: subtotal,
        status: 'Pending',
        riderId: null,
        declineReason: null,
        log: [{ time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}), msg: 'Order Submitted' }]
    };

    // 2. Add to Global Database
    state.orders.push(newOrder);

    // 3. Clear cart
    cart = [];
    
    // Close Modal and show Live Tracker
    closeCheckoutModal();
    
    // Reveal live order progress section
    document.getElementById('customer-tracker-section').style.display = 'block';
    document.getElementById('nav-tracker-link').style.display = 'block';

    // Sync all views
    syncState();

    // Scroll to tracker
    document.getElementById('customer-tracker-section').scrollIntoView();
}


// ==========================================================================
// CUSTOMER PORTAL - LIVE TRACKING RENDERING
// ==========================================================================
function renderCustomerTracker() {
    const trackerContainer = document.getElementById('tracker-card-container');
    if (!trackerContainer) return;

    if (state.orders.length === 0) {
        document.getElementById('customer-tracker-section').style.display = 'none';
        document.getElementById('nav-tracker-link').style.display = 'none';
        return;
    }

    // Identify the latest customer order for live tracking
    const activeOrder = state.orders[state.orders.length - 1];
    
    // Stepper progress line math
    let progressWidth = '0%';
    if (activeOrder.status === 'Accepted') progressWidth = '33%';
    if (activeOrder.status === 'Out for Delivery') progressWidth = '66%';
    if (activeOrder.status === 'Delivered') progressWidth = '100%';

    // Step state helpers
    let step1Class = "t-step completed"; // Placed is always completed
    let step2Class = "t-step";
    let step3Class = "t-step";
    let step4Class = "t-step";

    if (activeOrder.status === 'Pending' || activeOrder.status === 'Declined') {
        step2Class = "t-step active";
    } else if (activeOrder.status === 'Assigned') {
        step2Class = "t-step active";
    } else if (activeOrder.status === 'Accepted') {
        step2Class = "t-step completed";
        step3Class = "t-step active";
    } else if (activeOrder.status === 'Out for Delivery') {
        step2Class = "t-step completed";
        step3Class = "t-step completed";
        step4Class = "t-step active";
    } else if (activeOrder.status === 'Delivered') {
        step2Class = "t-step completed";
        step3Class = "t-step completed";
        step4Class = "t-step completed";
    }

    // Determine Status Text
    let statusText = "Awaiting Admin Allocation";
    let statusClass = "status-tag-pending";
    if (activeOrder.status === 'Assigned') {
        statusText = "Rider Assigned (Awaiting Response)";
        statusClass = "status-tag-assigned";
    } else if (activeOrder.status === 'Accepted') {
        statusText = "Order Preparing";
        statusClass = "status-tag-accepted";
    } else if (activeOrder.status === 'Out for Delivery') {
        statusText = "Out for Doorstep Delivery";
        statusClass = "status-tag-dispatched";
    } else if (activeOrder.status === 'Delivered') {
        statusText = "Arrived & Delivered (COD Complete)";
        statusClass = "status-tag-delivered";
    } else if (activeOrder.status === 'Declined') {
        statusText = "Pending Fleet Allocation";
        statusClass = "status-tag-declined";
    }

    // Rider details block
    let riderBlockHtml = `
        <div class="tracker-info-box">
            <h4>Delivery Executive</h4>
            <p style="color: var(--text-muted);"><i class="bi bi-hourglass-split"></i> Awaiting administrative assignment...</p>
        </div>
    `;
    
    if (activeOrder.riderId) {
        const assignedRider = state.riders.find(r => r.id === activeOrder.riderId);
        if (assignedRider) {
            riderBlockHtml = `
                <div class="tracker-info-box">
                    <h4>Delivery Executive</h4>
                    <p style="font-weight: 700;"><i class="bi bi-bicycle" style="color:var(--primary);"></i> ${assignedRider.name}</p>
                    <p style="font-size:12px; color: var(--text-muted); margin-top:2px;">Phone: +91 ${assignedRider.phone}</p>
                </div>
            `;
        }
    }

    // Compile items list HTML
    let itemsListDesc = activeOrder.items.map(i => `${i.name} (x${i.quantity})`).join(', ');

    trackerContainer.innerHTML = `
        <div class="tracker-header">
            <div class="tracker-id">Order ID: <span>${activeOrder.id}</span></div>
            <div class="tracker-status-tag ${statusClass}">${statusText}</div>
        </div>

        <div class="tracker-stepper">
            <div class="stepper-progress-bar">
                <div class="stepper-progress-fill" style="width: ${progressWidth};"></div>
            </div>
            
            <div class="${step1Class}">
                <div class="t-step-circle"><i class="bi bi-file-earmark-check"></i></div>
                <span class="t-step-label">Placed</span>
            </div>
            <div class="${step2Class}">
                <div class="t-step-circle"><i class="bi bi-shield-check"></i></div>
                <span class="t-step-label">Accepted</span>
            </div>
            <div class="${step3Class}">
                <div class="t-step-circle"><i class="bi bi-truck"></i></div>
                <span class="t-step-label">Dispatched</span>
            </div>
            <div class="${step4Class}">
                <div class="t-step-circle"><i class="bi bi-house-check"></i></div>
                <span class="t-step-label">Delivered</span>
            </div>
        </div>

        <div class="tracker-details-grid">
            <div>
                <div class="tracker-info-box" style="margin-bottom: 20px;">
                    <h4>Delivery Destination</h4>
                    <p><strong>Address:</strong> ${activeOrder.address}</p>
                    <p style="font-size: 13px; color: var(--text-silver); margin-top: 4px;">Branch Outlet: ${activeOrder.branch} | Schedule: ${activeOrder.schedule}</p>
                </div>
                <div class="tracker-info-box">
                    <h4>Items Checklist</h4>
                    <p>${itemsListDesc}</p>
                </div>
            </div>
            
            <div style="border-left: 1px solid var(--border-glass); padding-left: 30px;">
                ${riderBlockHtml}
                <div class="tracker-info-box" style="margin-top: 20px;">
                    <h4>Estimated Amount</h4>
                    <p style="font-size: 20px; font-weight: 800; color: var(--primary);">₹${activeOrder.total} <span style="font-size:12px; color:var(--text-silver); font-weight:400;">(Cash on Delivery)</span></p>
                </div>
            </div>
        </div>
    `;
}


// ==========================================================================
// ADMIN CONSOLE PORTAL - METRICS & ALLOCATIONS
// ==========================================================================
function renderAdminConsole() {
    const loginPanel = document.getElementById('admin-login-panel');
    const layoutPanel = document.getElementById('admin-layout-panel');

    if (state.adminLoggedIn) {
        if (loginPanel) loginPanel.style.display = 'none';
        if (layoutPanel) layoutPanel.style.display = 'block';
    } else {
        if (loginPanel) loginPanel.style.display = 'flex';
        if (layoutPanel) layoutPanel.style.display = 'none';
        return; // Don't proceed to render list when locked
    }

    const ordersTable = document.getElementById('admin-orders-table-body');
    const pendingBadge = document.getElementById('admin-pending-count');
    const revenueLabel = document.getElementById('stat-revenue');
    const ordersCountLabel = document.getElementById('stat-orders');
    const activeRidersList = document.getElementById('admin-riders-list');

    if (!ordersTable) return;

    // 1. Math calculations for metrics
    let totalRevenue = 0;
    let totalOrders = state.orders.length;
    let pendingCount = 0;

    state.orders.forEach(o => {
        if (o.status === 'Delivered') {
            totalRevenue += o.total;
        }
        if (o.status === 'Pending' || o.status === 'Declined') {
            pendingCount++;
        }
    });

    if (revenueLabel) revenueLabel.textContent = `₹${totalRevenue}`;
    if (ordersCountLabel) ordersCountLabel.textContent = totalOrders;
    if (pendingBadge) pendingBadge.textContent = `${pendingCount} Pending`;

    // 2. Render Orders Datatable rows
    if (state.orders.length === 0) {
        ordersTable.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 40px;">
                    <i class="bi bi-inbox" style="font-size: 30px; display:block; margin-bottom: 10px;"></i>
                    No customer orders received yet. Switch to "Customer View" to place an order!
                </td>
            </tr>
        `;
    } else {
        let tableRowsHtml = '';
        
        // Reverse array to show newest orders at the top
        const reversedOrders = [...state.orders].reverse();

        reversedOrders.forEach(order => {
            let itemsHtml = order.items.map(i => `• ${i.name} (x${i.quantity})`).join('<br>');
            
            // Build Status Tag
            let statusClass = "pending";
            if (order.status === 'Assigned') statusClass = "assigned";
            if (order.status === 'Accepted') statusClass = "accepted";
            if (order.status === 'Out for Delivery') statusClass = "dispatched";
            if (order.status === 'Delivered') statusClass = "delivered";
            if (order.status === 'Declined') statusClass = "declined";

            let actionHtml = '';
            
            if (order.status === 'Pending' || order.status === 'Declined') {
                // Render Select Rider allocations dropdown
                let selectOptions = `<option value="" disabled selected>-- Select Rider --</option>`;
                state.riders.forEach(r => {
                    const workload = state.orders.filter(o => o.riderId === r.id && o.status !== 'Delivered').length;
                    selectOptions += `<option value="${r.id}">${r.name} (${workload === 0 ? 'Idle' : 'Busy'})</option>`;
                });
                
                let declineWarning = order.status === 'Declined' ? `<div style="color:#ff4d4d; font-size:10px; font-weight:700; margin-bottom:4px;"><i class="bi bi-exclamation-triangle"></i> PREVIOUS RIDER DECLINED</div>` : '';

                actionHtml = `
                    <div class="admin-select-dispatch">
                        ${declineWarning}
                        <select class="admin-select" id="alloc-select-${order.id}">
                            ${selectOptions}
                        </select>
                        <button class="btn-dispatch" onclick="assignRider('${order.id}')">
                            <i class="bi bi-send"></i> Dispatch
                        </button>
                    </div>
                `;
            } else {
                const assignedRider = state.riders.find(r => r.id === order.riderId);
                const rName = assignedRider ? assignedRider.name : 'Unknown';
                
                if (order.status === 'Assigned') {
                    actionHtml = `<span style="font-size:12px; color: var(--text-silver);"><i class="bi bi-hourglass"></i> Sent to ${rName}</span>`;
                } else if (order.status === 'Accepted') {
                    actionHtml = `<span style="font-weight:600; color: var(--primary);"><i class="bi bi-box-seam"></i> Preparing with ${rName}</span>`;
                } else if (order.status === 'Out for Delivery') {
                    actionHtml = `<span style="font-weight:600; color: var(--alkaline);"><i class="bi bi-bicycle"></i> Out with ${rName}</span>`;
                } else if (order.status === 'Delivered') {
                    actionHtml = `<span style="font-weight:700; color: #00FFB9;"><i class="bi bi-check2-all"></i> Delivered by ${rName}</span>`;
                }
            }

            tableRowsHtml += `
                <tr>
                    <td>
                        <strong>${order.id}</strong>
                        <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">Ajmer | ${order.schedule}</div>
                    </td>
                    <td>
                        <strong>${order.name}</strong>
                        <div style="font-size:11px; color:var(--text-silver); margin-top:2px;">+91 ${order.phone}</div>
                        <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">Address: ${order.address}</div>
                    </td>
                    <td style="font-size: 13px;">${itemsHtml}</td>
                    <td>
                        <strong style="color:var(--primary); font-size:16px;">₹${order.total}</strong>
                        <div style="font-size:10px; color:var(--text-muted);">COD</div>
                    </td>
                    <td>
                        <div class="badge-status ${statusClass}" style="margin-bottom: 8px;">${order.status}</div>
                        ${actionHtml}
                    </td>
                </tr>
            `;
        });
        ordersTable.innerHTML = tableRowsHtml;
    }

    // 3. Render Admin Riders Fleet Panel List
    if (activeRidersList) {
        let fleetHtml = '';
        state.riders.forEach(rider => {
            // Check current active rider order status
            const activeOrder = state.orders.find(o => o.riderId === rider.id && o.status !== 'Delivered');
            
            let statusDotClass = "idle";
            let workloadText = "Status: Online & Idle";
            
            if (activeOrder) {
                if (activeOrder.status === 'Assigned') {
                    statusDotClass = "assigned";
                    workloadText = `Workload: Offered ${activeOrder.id}`;
                } else {
                    statusDotClass = "delivery";
                    workloadText = `Workload: Delivering ${activeOrder.id}`;
                }
            }

            fleetHtml += `
                <div class="fleet-rider-card">
                    <span class="rider-status-dot ${statusDotClass}"></span>
                    <div class="fleet-rider-avatar"><i class="bi bi-person-bicycle"></i></div>
                    <div class="fleet-rider-info">
                        <h4>${rider.name}</h4>
                        <p>Phone: +91 ${rider.phone} | Ajmer Core</p>
                        <p style="font-weight: 600; color: ${statusDotClass==='idle'?'var(--alkaline)':statusDotClass==='assigned'?'#ffb703':'var(--primary)'}; margin-top:4px;">${workloadText}</p>
                    </div>
                </div>
            `;
        });
        activeRidersList.innerHTML = fleetHtml;
    }
}

// ADMIN CORE ACTION: ALLOCATE ORDER DISPATCH TO PARTICULAR RIDER
function assignRider(orderId) {
    const selectEl = document.getElementById(`alloc-select-${orderId}`);
    if (!selectEl) return;

    const riderId = selectEl.value;
    if (!riderId) {
        alert('Please select an active delivery rider before dispatching.');
        return;
    }

    const orderIndex = state.orders.findIndex(o => o.id === orderId);
    if (orderIndex > -1) {
        state.orders[orderIndex].status = 'Assigned';
        state.orders[orderIndex].riderId = riderId;
        state.orders[orderIndex].log.push({
            time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            msg: `Order Assigned to Rider ${riderId}`
        });

        // Toggle rider profile stats in app state
        const rIndex = state.riders.findIndex(r => r.id === riderId);
        if (rIndex > -1) {
            state.riders[rIndex].status = 'Assigned';
        }

        syncState();
    }
}


// ==========================================================================
// RIDER APP PORTAL - SMOKE-TEST SMARTPHONE SIMULATOR
// ==========================================================================
function updateActiveRiderProfile(riderId) {
    state.activeRiderId = riderId;
    syncState();
}

function renderRiderApp() {
    const loginGate = document.getElementById('phone-login-gate');
    const appContent = document.getElementById('phone-app-content');

    if (state.riderLoggedIn) {
        if (loginGate) loginGate.style.display = 'none';
        if (appContent) appContent.style.display = 'flex';
    } else {
        if (loginGate) loginGate.style.display = 'flex';
        if (appContent) appContent.style.display = 'none';
        
        // Sync the profile selector on login gate
        const loginSelector = document.getElementById('rider-login-selector');
        if (loginSelector) loginSelector.value = state.activeRiderId;
        return; // Don't proceed to render lists when locked
    }

    const riderOfferContainer = document.getElementById('rider-offer-container');
    const riderTaskContainer = document.getElementById('rider-task-container');
    const nameLabel = document.getElementById('rider-display-name');
    const statusLabel = document.getElementById('rider-display-status');

    if (!riderOfferContainer) return;

    // Identify active simulated rider
    const activeRider = state.riders.find(r => r.id === state.activeRiderId);
    if (!activeRider) return;

    // Render header profile metadata
    if (nameLabel) nameLabel.textContent = activeRider.name;
    
    // Check if the rider currently has active jobs
    const activeOrder = state.orders.find(o => o.riderId === activeRider.id && o.status !== 'Delivered');

    if (statusLabel) {
        if (activeOrder) {
            statusLabel.textContent = activeOrder.status === 'Assigned' ? "Offer Pending" : "On Active Delivery";
            statusLabel.className = "rider-status-label busy";
        } else {
            statusLabel.textContent = "Online & Idle";
            statusLabel.className = "rider-status-label online";
        }
    }

    // Default view state: resets
    riderOfferContainer.innerHTML = `
        <div class="phone-empty-state">
            <i class="bi bi-bell-slash"></i>
            <h4>No Dispatch Offers</h4>
            <p>Awaiting admin allocations. Make sure orders are placed as a customer, and assigned in the Admin Console!</p>
        </div>
    `;
    riderOfferContainer.style.display = 'block';
    riderTaskContainer.style.display = 'none';

    if (activeOrder) {
        // If rider has an offered assignment that requires ACCEPT/DECLINE
        if (activeOrder.status === 'Assigned') {
            let itemsText = activeOrder.items.map(i => `${i.name} (x${i.quantity})`).join(', ');

            riderOfferContainer.innerHTML = `
                <div class="rider-offer-card">
                    <div class="offer-header">
                        <span>INCOMING DISPATCH OFFER</span>
                        <span>₹40 Payout</span>
                    </div>
                    <div class="offer-body">
                        <h4>Order ID: ${activeOrder.id}</h4>
                        <p><strong>Customer:</strong> ${activeOrder.name}</p>
                        <p><strong>Address:</strong> ${activeOrder.address}</p>
                        <p><strong>Items:</strong> ${itemsText}</p>
                        <p><strong>Total Cash to Collect:</strong> <span style="color:var(--primary); font-weight:700;">₹${activeOrder.total}</span></p>
                    </div>
                    <div class="offer-actions">
                        <button class="btn-rider-decline" onclick="declineOrderOffer('${activeOrder.id}')">Decline</button>
                        <button class="btn-rider-accept" onclick="acceptOrderOffer('${activeOrder.id}')">
                            <i class="bi bi-check2"></i> Accept Job
                        </button>
                    </div>
                </div>
            `;
            riderOfferContainer.style.display = 'block';
            riderTaskContainer.style.display = 'none';
        } 
        // If rider accepted and order is active (Preparing/Accepted or Out for Delivery)
        else if (activeOrder.status === 'Accepted' || activeOrder.status === 'Out for Delivery') {
            riderOfferContainer.style.display = 'none';
            
            let buttonText = "Mark as Dispatched (Out for Delivery)";
            let btnActionCall = `dispatchActiveOrder('${activeOrder.id}')`;
            let taskStageText = "Awaiting Kitchen / Branch preparation. Click below to load containers onto your bicycle/motorcycle and dispatch!";
            
            if (activeOrder.status === 'Out for Delivery') {
                buttonText = "Mark as Delivered (COD Complete)";
                btnActionCall = `deliverActiveOrder('${activeOrder.id}')`;
                taskStageText = "You are currently out for delivery! Deliver water to doorstep. Collect cash and mark complete.";
            }

            let itemsText = activeOrder.items.map(i => `• ${i.name} (x${i.quantity})`).join('<br>');

            riderTaskContainer.innerHTML = `
                <div class="rider-task-card">
                    <div class="task-header">
                        <h4>ACTIVE DISPATCH TASK</h4>
                        <strong style="color:var(--primary);">${activeOrder.id}</strong>
                    </div>
                    <div class="task-body">
                        <p><strong>Customer:</strong> ${activeOrder.name}</p>
                        <p><strong>Phone Contact:</strong> +91 ${activeOrder.phone}</p>
                        <p><strong>Address:</strong> ${activeOrder.address}</p>
                        <p style="margin: 12px 0;"><strong>Items to Pack:</strong><br>${itemsText}</p>
                        <p style="font-size:14px; border-top:1px solid var(--border-glass); padding-top:8px; margin-top:8px;">
                            <strong>Cash on Delivery:</strong> <span style="color:var(--alkaline); font-weight:800;">₹${activeOrder.total}</span>
                        </p>
                        <p style="font-size:10px; color:var(--text-muted); margin-top:12px; line-height:1.3;">
                            ${taskStageText}
                        </p>
                        
                        <button class="btn-task-action" onclick="${btnActionCall}">
                            ${buttonText} <i class="bi bi-chevron-right"></i>
                        </button>
                    </div>
                </div>
            `;
            riderTaskContainer.style.display = 'block';
        }
    }
}

// RIDER ACTIONS WIDGETS
function acceptOrderOffer(orderId) {
    const oIndex = state.orders.findIndex(o => o.id === orderId);
    if (oIndex > -1) {
        state.orders[oIndex].status = 'Accepted';
        state.orders[oIndex].log.push({
            time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            msg: 'Job Accepted by Rider'
        });
        
        // Sync rider profile state status
        const rIndex = state.riders.findIndex(r => r.id === state.activeRiderId);
        if (rIndex > -1) {
            state.riders[rIndex].status = 'On Delivery';
        }

        syncState();
    }
}

// RIDER COMFORT SYSTEM: DECLINE ORDER ASSIGNMENT
function declineOrderOffer(orderId) {
    const oIndex = state.orders.findIndex(o => o.id === orderId);
    if (oIndex > -1) {
        const order = state.orders[oIndex];
        
        // Revert status to 'Declined' (which lists as Pending for the Admin with decline warning)
        order.status = 'Declined';
        order.riderId = null; // Remove rider reference
        order.log.push({
            time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            msg: 'Job Offered but Declined by Rider'
        });

        // Set rider status back to Idle
        const rIndex = state.riders.findIndex(r => r.id === state.activeRiderId);
        if (rIndex > -1) {
            state.riders[rIndex].status = 'Idle';
        }

        syncState();
    }
}

function dispatchActiveOrder(orderId) {
    const oIndex = state.orders.findIndex(o => o.id === orderId);
    if (oIndex > -1) {
        state.orders[oIndex].status = 'Out for Delivery';
        state.orders[oIndex].log.push({
            time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            msg: 'Order Dispatched / On the Way'
        });
        syncState();
    }
}

function deliverActiveOrder(orderId) {
    const oIndex = state.orders.findIndex(o => o.id === orderId);
    if (oIndex > -1) {
        state.orders[oIndex].status = 'Delivered';
        state.orders[oIndex].log.push({
            time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            msg: 'Order Delivered Successfully'
        });

        // Set rider status back to Idle
        const rIndex = state.riders.findIndex(r => r.id === state.activeRiderId);
        if (rIndex > -1) {
            state.riders[rIndex].status = 'Idle';
        }

        syncState();
    }
}


// ==========================================================================
// MOCK GOOGLE MAPS NAVIGATION DIALOG
// ==========================================================================
function openRiderMapsModal(orderId) {
    const modal = document.getElementById('maps-modal-overlay');
    if (!modal) return;

    const order = state.orders.find(o => o.id === orderId);
    const timeEst = document.getElementById('maps-time-estimate');
    const instruction = document.getElementById('maps-instruction-label');

    if (order) {
        if (timeEst) {
            // Random route duration
            timeEst.textContent = (order.branch === 'Vaishali Nagar' ? '8-10 mins' : '12-15 mins');
        }
        if (instruction) {
            instruction.textContent = `Route details from NP Waters ${order.branch} HQ to customer ${order.name} at: ${order.address}. Follow turn-by-turn guidelines.`;
        }
    }

    modal.classList.add('active');
}

function closeRiderMapsModal() {
    const modal = document.getElementById('maps-modal-overlay');
    if (modal) modal.classList.remove('active');
}

// ==========================================================================
// RIDER APP SUB-NAV NAVIGATION TABS
// ==========================================================================
function switchRiderAppTab(tabName) {
    const navItems = document.querySelectorAll('.phone-bottom-nav .phone-nav-item');
    navItems.forEach(item => {
        if (item.textContent.trim().toLowerCase().includes(tabName.toLowerCase())) {
            item.classList.add('active');
        } else if (!item.getAttribute('onclick')) { // Don't strip active from log/logout
            item.classList.remove('active');
        }
    });

    const offerContainer = document.getElementById('rider-offer-container');
    const taskContainer = document.getElementById('rider-task-container');
    const earningsContainer = document.getElementById('rider-earnings-container');

    if (tabName === 'jobs') {
        if (offerContainer) offerContainer.style.display = 'block';
        if (taskContainer) taskContainer.style.display = 'none';
        if (earningsContainer) earningsContainer.style.display = 'none';
        renderRiderApp();
    } else if (tabName === 'earnings') {
        if (offerContainer) offerContainer.style.display = 'none';
        if (taskContainer) taskContainer.style.display = 'none';
        if (earningsContainer) earningsContainer.style.display = 'block';
        renderRiderEarnings();
    }
}

function renderRiderEarnings() {
    const earningsVal = document.getElementById('rider-earnings-total');
    const countVal = document.getElementById('rider-deliveries-count');
    const historyList = document.getElementById('rider-history-list');

    if (!earningsVal || !historyList) return;

    // Filter completed orders for active rider
    const completed = state.orders.filter(o => o.riderId === state.activeRiderId && o.status === 'Delivered');
    const earnings = completed.length * 40; // ₹40 payout per delivery

    earningsVal.textContent = `₹${earnings}`;
    if (countVal) countVal.textContent = `${completed.length} Completed Deliveries`;

    if (completed.length === 0) {
        historyList.innerHTML = `
            <div style="text-align: center; color: var(--text-muted); font-size: 12px; padding: 20px;">
                <i class="bi bi-clock" style="font-size: 24px; display:block; margin-bottom: 5px;"></i>
                No completed jobs yet. Keep delivering!
            </div>
        `;
    } else {
        let html = '';
        completed.forEach(order => {
            html += `
                <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--border-glass); border-radius: 8px; padding: 10px; font-size: 11px;">
                    <div style="display:flex; justify-content:space-between; margin-bottom: 3px;">
                        <strong>ID: ${order.id}</strong>
                        <span style="color:#25d366; font-weight:700;">+₹40</span>
                    </div>
                    <div style="color:var(--text-silver);">${order.address}</div>
                    <div style="color:var(--text-muted); font-size:9px; margin-top:2px;">Delivered at COD: ₹${order.total}</div>
                </div>
            `;
        });
        historyList.innerHTML = html;
    }
}

// ==========================================================================
// MOCK SOUND NOTIFICATION ALERT CHIME
// ==========================================================================
function playNotificationSound() {
    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        const ctx = new AudioContextClass();
        
        // Dynamic oscillator chime sound
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime); // Pitch (High A)
        osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.15);
        
        gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.4);
    } catch (e) {
        console.log("Audio notification failed: ", e);
    }
}

// ==========================================================================
// SIMULATED CUSTOMER OTP SECURITY LOCK
// ==========================================================================
function sendCustomerOTP() {
    const phone = document.getElementById('cust-phone').value.trim();
    const otpMsg = document.getElementById('otp-message');
    const otpGroup = document.getElementById('otp-simulation-group');
    const sendBtn = document.getElementById('send-otp-btn');

    if (!phone || !/^[0-9]{10}$/.test(phone)) {
        alert('Please enter a valid 10-digit mobile number before requesting an OTP code.');
        return;
    }

    if (sendBtn) {
        sendBtn.disabled = true;
        sendBtn.innerHTML = `<i class="bi bi-hourglass-split animate-pulse"></i> Sending SMS...`;
    }

    // Play notification sound on sending
    playNotificationSound();

    setTimeout(() => {
        if (otpGroup) otpGroup.style.display = 'block';
        if (otpMsg) {
            otpMsg.textContent = 'Demo verification SMS sent! Use security code: 4812';
            otpMsg.style.color = 'var(--primary)';
        }
        if (sendBtn) {
            sendBtn.innerHTML = `<i class="bi bi-arrow-repeat"></i> Resend Verification OTP`;
            sendBtn.disabled = false;
        }
    }, 1500);
}

function verifyCustomerOTP() {
    const entered = document.getElementById('cust-otp').value.trim();
    const otpMsg = document.getElementById('otp-message');

    if (entered === '4812') {
        state.customerVerified = true;
        if (otpMsg) {
            otpMsg.textContent = '✓ Mobile Verified Successfully!';
            otpMsg.style.color = '#00FFB9';
        }
        document.getElementById('cust-otp').disabled = true;
        document.getElementById('cust-phone').disabled = true;
        document.getElementById('send-otp-btn').style.display = 'none';
        
        playNotificationSound();
    } else {
        alert('Incorrect simulated security OTP code! Please enter 4812.');
    }
}

// Payment method layout toggle
function togglePaymentFields(method) {
    const onlineFields = document.getElementById('online-payment-fields');
    if (onlineFields) {
        onlineFields.style.display = (method === 'online' ? 'block' : 'none');
    }
}

// ==========================================================================
// ADMIN SUB-TABS VIEW MANAGER
// ==========================================================================
function switchAdminTab(tabName) {
    // Hide all sub-tabs content
    const contents = document.querySelectorAll('.admin-tab-content');
    contents.forEach(content => {
        content.classList.remove('active');
        content.style.display = 'none';
    });

    // Deselect tab buttons
    const tabBtns = document.querySelectorAll('.admin-sub-tabs .sim-tab');
    tabBtns.forEach(btn => {
        btn.classList.remove('active');
    });

    // Make target active
    const targetContent = document.getElementById(`admin-tab-${tabName}`);
    const targetBtn = document.getElementById(`admin-tab-btn-${tabName}`);

    if (targetContent) {
        targetContent.classList.add('active');
        targetContent.style.display = 'block';
    }
    if (targetBtn) {
        targetBtn.classList.add('active');
    }

    // Refresh contents
    if (tabName === 'products') renderAdminProducts();
    if (tabName === 'riders') renderAdminRiders();
    if (tabName === 'manual') renderManualProducts();
    if (tabName === 'showcase') renderAdminGallery();
}

// ==========================================================================
// PRODUCT CATALOG MANAGEMENT
// ==========================================================================
function toggleAddProductForm(show) {
    const form = document.getElementById('product-form-container');
    if (!form) return;
    
    if (show) {
        document.getElementById('admin-product-form').reset();
        document.getElementById('form-product-id').value = '';
        document.getElementById('product-form-title').textContent = 'Add New Hydration Product';
        form.style.display = 'block';
    } else {
        form.style.display = 'none';
    }
}

function handleProductFileUpload(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('form-product-img').value = e.target.result;
        };
        reader.readAsDataURL(input.files[0]);
    }
}

function handleProductFormSubmit(e) {
    e.preventDefault();

    const id = document.getElementById('form-product-id').value;
    const name = document.getElementById('form-product-name').value.trim();
    const size = document.getElementById('form-product-size').value.trim();
    const price = parseInt(document.getElementById('form-product-price').value);
    const badge = document.getElementById('form-product-badge').value.trim();
    const desc = document.getElementById('form-product-desc').value.trim();
    const img = document.getElementById('form-product-img').value.trim() || 'assets/jar.png';

    if (id) {
        // Edit existing
        const pIndex = state.products.findIndex(p => p.id === id);
        if (pIndex > -1) {
            state.products[pIndex] = { id, name, size, price, badge, desc, img };
        }
    } else {
        // Add new
        const newId = 'prod-' + Date.now();
        state.products.push({ id: newId, name, size, price, badge, desc, img });
    }

    toggleAddProductForm(false);
    syncState();
}

function editProduct(id) {
    const prod = state.products.find(p => p.id === id);
    if (!prod) return;

    document.getElementById('form-product-id').value = prod.id;
    document.getElementById('form-product-name').value = prod.name;
    document.getElementById('form-product-size').value = prod.size;
    document.getElementById('form-product-price').value = prod.price;
    document.getElementById('form-product-badge').value = prod.badge;
    document.getElementById('form-product-desc').value = prod.desc;
    document.getElementById('form-product-img').value = prod.img;

    document.getElementById('product-form-title').textContent = 'Edit Product: ' + prod.name;
    document.getElementById('product-form-container').style.display = 'block';
}

function deleteProduct(id) {
    if (confirm("Are you sure you want to remove this product from the customer storefront?")) {
        state.products = state.products.filter(p => p.id !== id);
        syncState();
    }
}

function renderAdminProducts() {
    const tableBody = document.getElementById('admin-products-table-body');
    if (!tableBody) return;

    if (!state.products || state.products.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 30px;">
                    No products added to catalog yet. Click "Add New Product" above!
                </td>
            </tr>
        `;
        return;
    }

    let html = '';
    state.products.forEach(p => {
        const imgUrl = p.img || 'assets/jar.png';
        html += `
            <tr>
                <td><img src="${imgUrl}" onerror="this.onerror=null; this.src=getFallbackImage('${imgUrl}');" alt="${p.name}" style="width: 40px; height: 40px; border-radius: 8px; object-fit: cover; border: 1px solid var(--border-glass);"></td>
                <td>
                    <strong>${p.name}</strong>
                    <div style="font-size: 11px; color: var(--text-muted); margin-top:2px;">${p.desc ? p.desc.substring(0, 45) + '...' : ''}</div>
                </td>
                <td>${p.size}</td>
                <td><strong style="color:var(--primary);">₹${p.price}</strong></td>
                <td><span style="background: rgba(0, 242, 254, 0.1); color: var(--primary); padding: 2px 6px; border-radius: 4px; font-size:10px;">${p.badge || 'None'}</span></td>
                <td>
                    <button class="btn-action-icon" onclick="editProduct('${p.id}')"><i class="bi bi-pencil"></i> Edit</button>
                    <button class="btn-action-icon delete" onclick="deleteProduct('${p.id}')"><i class="bi bi-trash3"></i> Remove</button>
                </td>
            </tr>
        `;
    });
    tableBody.innerHTML = html;
}

// ==========================================================================
// RIDER FLEET MANAGEMENT
// ==========================================================================
function toggleAddRiderForm(show) {
    const form = document.getElementById('rider-form-container');
    if (!form) return;
    form.style.display = (show ? 'block' : 'none');
    if (show) document.getElementById('admin-rider-form').reset();
}

function handleRiderFormSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('form-rider-name').value.trim();
    const phone = document.getElementById('form-rider-phone').value.trim();
    const desc = document.getElementById('form-rider-desc').value.trim() || 'Ajmer Core Delivery Sector';
    const pin = document.getElementById('form-rider-pin').value.trim();
    const id = 'rider-' + Date.now();

    state.riders.push({ id, name, status: 'Idle', phone, pin, desc });
    toggleAddRiderForm(false);
    
    // Add to rider dropdown selector in login view dynamically
    const loginSelector = document.getElementById('rider-login-selector');
    const profileSelector = document.getElementById('rider-profile-selector');
    if (loginSelector) {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = `${name} (${desc.substring(0, 15)})`;
        loginSelector.appendChild(opt);
    }
    if (profileSelector) {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = `${name} (${desc.substring(0, 15)})`;
        profileSelector.appendChild(opt);
    }

    syncState();
}

function deleteRider(id) {
    if (confirm("Are you sure you want to delete this delivery executive's profile?")) {
        state.riders = state.riders.filter(r => r.id !== id);
        syncState();
    }
}

function renderAdminRiders() {
    const tableBody = document.getElementById('admin-riders-table-body');
    if (!tableBody) return;

    let html = '';
    state.riders.forEach(r => {
        // Active duty check
        const activeOrder = state.orders.find(o => o.riderId === r.id && o.status !== 'Delivered');
        const workload = activeOrder ? `Busy (${activeOrder.id})` : 'Idle';
        
        html += `
            <tr>
                <td><strong>${r.id}</strong></td>
                <td><strong>${r.name}</strong></td>
                <td>+91 ${r.phone}</td>
                <td>${r.desc || 'General Sector'}</td>
                <td><code style="background: rgba(255,255,255,0.05); padding: 2px 6px; border-radius: 4px;">${r.pin}</code></td>
                <td><span style="color: ${activeOrder ? 'var(--accent)' : 'var(--alkaline)'}; font-weight:700;">${workload}</span></td>
                <td>
                    <button class="btn-action-icon delete" onclick="deleteRider('${r.id}')" ${r.id.startsWith('rider-') && r.id.length < 9 ? 'disabled' : ''}><i class="bi bi-person-x"></i> Remove</button>
                </td>
            </tr>
        `;
    });
    tableBody.innerHTML = html;
}

// ==========================================================================
// MANUAL ON-CALL BOOKINGS
// ==========================================================================
function renderManualProducts() {
    const container = document.getElementById('manual-products-list');
    if (!container) return;

    let html = '';
    state.products.forEach(p => {
        html += `
            <div style="display:flex; justify-content:space-between; align-items:center; background: rgba(255,255,255,0.02); padding: 10px; border-radius: 8px; border: 1px solid var(--border-glass);">
                <div>
                    <strong style="font-size:12px; color:var(--text-white);">${p.name}</strong>
                    <div style="font-size:10px; color:var(--text-muted);">₹${p.price} per unit</div>
                </div>
                <div style="display:flex; gap: 8px; align-items:center;">
                    <button type="button" class="cart-qty-btn" style="width:25px; height:25px;" onclick="adjustManualQty('${p.id}', -1)">-</button>
                    <span id="manual-qty-${p.id}" class="manual-product-qty" style="font-size:13px; font-weight:700; width:20px; text-align:center; color: var(--primary);" data-id="${p.id}">0</span>
                    <button type="button" class="cart-qty-btn" style="width:25px; height:25px;" onclick="adjustManualQty('${p.id}', 1)">+</button>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

function adjustManualQty(id, delta) {
    const qtySpan = document.getElementById(`manual-qty-${id}`);
    if (qtySpan) {
        let val = parseInt(qtySpan.textContent) + delta;
        if (val < 0) val = 0;
        qtySpan.textContent = val;
        updateManualOrderTotal();
    }
}

function updateManualOrderTotal() {
    let total = 0;
    const qtySpans = document.querySelectorAll('.manual-product-qty');
    qtySpans.forEach(span => {
        const id = span.getAttribute('data-id');
        const qty = parseInt(span.textContent);
        const prod = PRODUCTS_DB[id];
        total += prod.price * qty;
    });

    const totalDisplay = document.getElementById('manual-total-amount');
    if (totalDisplay) totalDisplay.textContent = `₹${total}`;
}

function handleManualOrderSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('manual-cust-name').value.trim();
    const phone = document.getElementById('manual-cust-phone').value.trim();
    const branch = document.getElementById('manual-cust-branch').value;
    const address = document.getElementById('manual-cust-address').value.trim();

    // Compile items list
    let orderItems = [];
    let subtotal = 0;

    const qtySpans = document.querySelectorAll('.manual-product-qty');
    qtySpans.forEach(span => {
        const id = span.getAttribute('data-id');
        const qty = parseInt(span.textContent);
        if (qty > 0) {
            const prod = PRODUCTS_DB[id];
            subtotal += prod.price * qty;
            orderItems.push({ id, name: prod.name, price: prod.price, quantity: qty });
        }
    });

    if (orderItems.length === 0) {
        alert('Please add at least 1 product item quantity before logging order.');
        return;
    }

    const orderIdNum = Math.floor(100000 + Math.random() * 900000);
    const newOrder = {
        id: `NP-${orderIdNum}-AJM`,
        name: name,
        phone: phone,
        branch: branch,
        address: address,
        schedule: 'Immediate On-Call Call Order',
        items: orderItems,
        total: subtotal,
        status: 'Pending',
        riderId: null,
        declineReason: null,
        log: [{ time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}), msg: 'Telephone Call Order logged by Admin' }]
    };

    state.orders.push(newOrder);
    
    // Play alert sound for new logged call order
    playNotificationSound();

    // Reset Form
    document.getElementById('admin-manual-order-form').reset();
    qtySpans.forEach(span => span.textContent = '0');
    document.getElementById('manual-total-amount').textContent = '₹0';

    alert(`✓ Telephone Call Order ${newOrder.id} logged successfully! Routed straight to live dispatch queue.`);
    switchAdminTab('orders');
    syncState();
}

// ==========================================================================
// MEDIA GALLERY INLINE MANAGEMENT
// ==========================================================================
function toggleAddShowcaseForm(show) {
    const form = document.getElementById('showcase-form-container');
    if (form) form.style.display = (show ? 'block' : 'none');
    if (show) document.getElementById('admin-showcase-form').reset();
}

function handleShowcaseFormSubmit(e) {
    e.preventDefault();

    const type = document.getElementById('form-media-type').value;
    const caption = document.getElementById('form-media-caption').value.trim();
    const url = document.getElementById('form-media-url').value.trim();

    state.mediaGallery.push({ type, caption, url });
    toggleAddShowcaseForm(false);
    syncState();
}

function deleteGalleryItem(index) {
    if (confirm("Are you sure you want to delete this media item from storefront showcase?")) {
        state.mediaGallery.splice(index, 1);
        syncState();
    }
}

function renderAdminGallery() {
    const list = document.getElementById('admin-gallery-list');
    if (!list) return;

    if (!state.mediaGallery || state.mediaGallery.length === 0) {
        list.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 30px; color: var(--text-muted); font-size:12px;">
                No media showcase published yet. Click "Add Photo/Video" above!
            </div>
        `;
        return;
    }

    let html = '';
    state.mediaGallery.forEach((item, index) => {
        const preview = item.type === 'video' 
            ? `<div style="background: rgba(0,0,0,0.4); border-radius:8px; height: 120px; display:flex; align-items:center; justify-content:center;"><i class="bi bi-play-circle" style="font-size:32px; color:var(--primary);"></i></div>`
            : `<img src="${item.url}" style="width: 100%; height: 120px; border-radius:8px; object-fit: cover;">`;
            
        html += `
            <div class="gallery-item" style="padding:10px; display:flex; flex-direction:column; justify-content:space-between;">
                ${preview}
                <div style="font-size: 11px; margin-top:8px; font-weight:700; color:var(--text-white); text-align:center;">${item.caption}</div>
                <button class="btn-outline" style="margin-top: 10px; padding: 4px; font-size:11px; border-color:#ff4d4d; color:#ff4d4d;" onclick="deleteGalleryItem(${index})">
                    <i class="bi bi-trash"></i> Remove
                </button>
            </div>
        `;
    });
    list.innerHTML = html;
}

// ==========================================================================
// PORTAL CENTRAL CONFIGURATION SETTINGS
// ==========================================================================
function handleSettingsFormSubmit(e) {
    e.preventDefault();

    const phone = document.getElementById('settings-phone').value.trim();
    const desc = document.getElementById('settings-desc').value.trim();

    state.companyInfo = { phone, desc };
    alert('✓ Central Configurations Saved successfully! Updated support hotline and descriptions across storefront panels.');
    syncState();
}

// ==========================================================================
// SIMULATED COLD START RESET
// ==========================================================================
function resetSimulationData() {
    if (confirm("This will reset all simulated orders and fleet statuses. Proceed?")) {
        localStorage.removeItem('np_waters_state');
        state.orders = [];
        state.riders = [
            { id: 'rider-1', name: 'Rajesh Sharma', status: 'Idle', phone: '9414088111', pin: '1111', desc: 'Vaishali Nagar Branch' },
            { id: 'rider-2', name: 'Amit Verma', status: 'Idle', phone: '9414088222', pin: '2222', desc: 'Ana Sagar Branch' },
            { id: 'rider-3', name: 'Suresh Kumar', status: 'Idle', phone: '9414088333', pin: '3333', desc: 'Ramganj Branch' }
        ];
        state.companyInfo = {
            phone: '7820809988',
            desc: 'NP Waters Ajmer branch is the leading supplier of pure mineral water, alkaline water bottles, and 20L jars for daily supplies in offices and banks.'
        };
        state.mediaGallery = [
            { type: 'image', url: 'assets/hero.png', caption: 'Purity Delivered To Your Doorstep' }
        ];
        state.activeRiderId = 'rider-1';
        state.adminLoggedIn = false;
        state.riderLoggedIn = false;
        cart = [];
        
        // Hide Customer Tracker
        const tracker = document.getElementById('customer-tracker-section');
        const trackerLink = document.getElementById('nav-tracker-link');
        if (tracker) tracker.style.display = 'none';
        if (trackerLink) trackerLink.style.display = 'none';

        syncState();
        switchPortalView('customer');
    }
}

// ==========================================================================
// SECURITY ACCESS GATEWAY CREDENTIALS
// ==========================================================================
function attemptAdminLogin() {
    const userVal = document.getElementById('admin-user').value.trim();
    const passVal = document.getElementById('admin-pass').value.trim();
    const errorEl = document.getElementById('admin-login-error');
    
    // Hotline validation matching settings hotline
    const phoneVal = (state.companyInfo && state.companyInfo.phone) || '7820809988';

    if (userVal === 'owner' && passVal === phoneVal) {
        state.adminLoggedIn = true;
        document.getElementById('admin-pass').value = '';
        if (errorEl) errorEl.style.display = 'none';
        
        // Pre-populate settings form fields
        const setPhone = document.getElementById('settings-phone');
        const setDesc = document.getElementById('settings-desc');
        if (setPhone) setPhone.value = phoneVal;
        if (setDesc) setDesc.value = (state.companyInfo && state.companyInfo.desc) || '';

        syncState();
    } else {
        if (errorEl) {
            errorEl.style.display = 'block';
            errorEl.classList.remove('shake-anim');
            void errorEl.offsetWidth; // Reflow to restart shaking
            errorEl.classList.add('shake-anim');
        }
        document.getElementById('admin-pass').value = '';
    }
}

function bypassAdminLogin() {
    state.adminLoggedIn = true;
    
    const phoneVal = (state.companyInfo && state.companyInfo.phone) || '7820809988';
    const setPhone = document.getElementById('settings-phone');
    const setDesc = document.getElementById('settings-desc');
    if (setPhone) setPhone.value = phoneVal;
    if (setDesc) setDesc.value = (state.companyInfo && state.companyInfo.desc) || '';

    syncState();
}

function adminLogout() {
    state.adminLoggedIn = false;
    switchPortalView('customer');
}

function attemptRiderLogin() {
    const selector = document.getElementById('rider-login-selector');
    const pinInput = document.getElementById('rider-pin-input');
    const errorEl = document.getElementById('rider-login-error');
    
    if (!selector || !pinInput) return;
    
    const selectedRiderId = selector.value;
    const enteredPin = pinInput.value.trim();
    
    // Gets active pin passcode set by admin
    const rider = state.riders.find(r => r.id === selectedRiderId);
    const expectedPin = rider ? rider.pin : '0000';
    
    if (enteredPin === expectedPin) {
        state.riderLoggedIn = true;
        state.activeRiderId = selectedRiderId;
        pinInput.value = '';
        if (errorEl) errorEl.style.display = 'none';
        
        // Also sync the phone-profile-select on-device dropdown so it matches
        const phoneSelector = document.getElementById('rider-profile-selector');
        if (phoneSelector) phoneSelector.value = selectedRiderId;
        
        syncState();
    } else {
        if (errorEl) {
            errorEl.style.display = 'block';
            errorEl.classList.remove('shake-anim');
            void errorEl.offsetWidth; // Reflow to restart shaking
            errorEl.classList.add('shake-anim');
        }
        pinInput.value = '';
    }
}

function riderLogout() {
    state.riderLoggedIn = false;
    switchPortalView('customer');
}

function updateRiderPINPlaceholder(riderId) {
    const pinInput = document.getElementById('rider-pin-input');
    const errorEl = document.getElementById('rider-login-error');
    if (pinInput) pinInput.value = '';
    if (errorEl) errorEl.style.display = 'none';
}

// ==========================================================================
// COLD STARTUP INITIALIZATION
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    loadStateFromStorage();
    
    // Bind select options to riders selector inside Rider login app gate
    const loginSelector = document.getElementById('rider-login-selector');
    const profileSelector = document.getElementById('rider-profile-selector');
    if (loginSelector && state.riders) {
        loginSelector.innerHTML = '';
        state.riders.forEach(r => {
            const opt = document.createElement('option');
            opt.value = r.id;
            opt.textContent = `${r.name} (${r.desc ? r.desc.substring(0, 15) : 'HQ'})`;
            loginSelector.appendChild(opt);
        });
    }
    if (profileSelector && state.riders) {
        profileSelector.innerHTML = '';
        state.riders.forEach(r => {
            const opt = document.createElement('option');
            opt.value = r.id;
            opt.textContent = `${r.name} (${r.desc ? r.desc.substring(0, 15) : 'HQ'})`;
            profileSelector.appendChild(opt);
        });
    }

    if (profileSelector) {
        profileSelector.value = state.activeRiderId;
    }
    
    // Parse URL query parameters to support secure deep link logins
    const urlParams = new URLSearchParams(window.location.search);
    const portalParam = urlParams.get('portal');
    const simParam = urlParams.get('simulation');
    
    // Default initial view is ALWAYS the customer portal (storefront) for professional landing
    let initialView = 'customer';
    if (portalParam === 'admin') {
        initialView = 'admin';
    } else if (portalParam === 'rider') {
        initialView = 'rider';
    }
    
    if (simParam === 'true' || portalParam) {
        document.body.classList.add('simulation-active');
    }
    
    // Switch to target view and sync layout/colors
    switchPortalView(initialView);
    
    // Register PWA service worker for complete offline and app-store wrapping support
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./service-worker.js')
                .then(reg => console.log('NP Waters Service Worker registered:', reg.scope))
                .catch(err => console.error('NP Waters Service Worker registration failed:', err));
        });
    }
});
