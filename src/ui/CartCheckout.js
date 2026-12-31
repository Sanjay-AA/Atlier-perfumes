import { BRAND } from '../config/brand.js';

export class CartCheckout {
  constructor() {
    this.items = [];

    this.cartDrawer = document.getElementById('cart-drawer');
    this.cartBackdrop = document.getElementById('drawer-backdrop');
    this.cartItemsEl = document.getElementById('cart-items');
    this.cartTotalEl = document.getElementById('cart-total');
    this.cartCountEl = document.getElementById('cart-count');
    this.cartOpenBtn = document.getElementById('cart-open-btn');
    this.cartCloseBtn = document.getElementById('cart-close-btn');
    this.cartCheckoutBtn = document.getElementById('cart-checkout-btn');

    this.checkoutPanel = document.getElementById('checkout-panel');
    this.checkoutCloseBtn = document.getElementById('checkout-close-btn');
    this.checkoutSummaryEl = document.getElementById('checkout-summary');
    this.checkoutTotalEl = document.getElementById('checkout-total');
    this.checkoutForm = document.getElementById('checkout-form');
    this.checkoutSuccess = document.getElementById('checkout-success');

    this._bindEvents();
    this._renderCart();
  }

  _bindEvents() {
    this.cartOpenBtn?.addEventListener('click', () => this.openCart());
    this.cartCloseBtn?.addEventListener('click', () => this.closeAll());
    this.checkoutCloseBtn?.addEventListener('click', () => this.closeAll());
    this.cartBackdrop?.addEventListener('click', () => this.closeAll());

    this.cartCheckoutBtn?.addEventListener('click', () => {
      if (this.items.length === 0) return;
      this.openCheckout(this.items);
    });

    this.checkoutForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.checkoutForm.hidden = true;
      if (this.checkoutSuccess) this.checkoutSuccess.hidden = false;
      this.items = [];
      this._renderCart();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeAll();
    });

    window.addEventListener('atlier:add-to-cart', (e) => {
      this.addItem(e.detail);
      this.openCart();
    });

    window.addEventListener('atlier:buy-now', (e) => {
      const product = e.detail;
      this.openCheckout([{ product, qty: 1 }]);
    });
  }

  addItem(product) {
    if (!product) return;
    const existing = this.items.find((x) => x.product.id === product.id);
    if (existing) {
      existing.qty += 1;
    } else {
      this.items.push({ product, qty: 1 });
    }
    this._renderCart();
  }

  updateQty(id, delta) {
    const idx = this.items.findIndex((x) => x.product.id === id);
    if (idx === -1) return;
    this.items[idx].qty += delta;
    if (this.items[idx].qty <= 0) {
      this.items.splice(idx, 1);
    }
    this._renderCart();
  }

  removeItem(id) {
    this.items = this.items.filter((x) => x.product.id !== id);
    this._renderCart();
  }

  _formatPrice(num) {
    return `${BRAND.currency}${num.toLocaleString('en-IN')}`;
  }

  _renderCart() {
    const totalQty = this.items.reduce((sum, x) => sum + x.qty, 0);
    const totalPrice = this.items.reduce((sum, x) => sum + x.product.price * x.qty, 0);

    if (this.cartCountEl) this.cartCountEl.textContent = String(totalQty);
    if (this.cartTotalEl) this.cartTotalEl.textContent = this._formatPrice(totalPrice);
    if (this.cartCheckoutBtn) this.cartCheckoutBtn.disabled = this.items.length === 0;

    if (!this.cartItemsEl) return;
    if (this.items.length === 0) {
      this.cartItemsEl.innerHTML = '<p class="cart__empty">Your bag is currently empty.</p>';
      return;
    }

    this.cartItemsEl.innerHTML = '';
    this.items.forEach(({ product, qty }) => {
      const row = document.createElement('div');
      row.className = 'cart__item';
      row.innerHTML = `
        <div class="cart__swatch" style="background:${product.liquidColor}"></div>
        <div class="cart__item-info">
          <div class="cart__item-name">${product.name}</div>
          <div class="cart__item-meta">${product.size} · ${this._formatPrice(product.price)}</div>
          <div class="cart__item-controls">
            <button type="button" class="cart__qty-btn" aria-label="Decrease quantity">−</button>
            <span class="cart__qty-val">${qty}</span>
            <button type="button" class="cart__qty-btn" aria-label="Increase quantity">+</button>
            <button type="button" class="cart__remove-btn">Remove</button>
          </div>
        </div>
      `;
      const [decBtn, incBtn, remBtn] = row.querySelectorAll('button');
      decBtn.addEventListener('click', () => this.updateQty(product.id, -1));
      incBtn.addEventListener('click', () => this.updateQty(product.id, 1));
      remBtn.addEventListener('click', () => this.removeItem(product.id));
      this.cartItemsEl.appendChild(row);
    });
  }

  openCart() {
    this.checkoutPanel?.classList.remove('is-open');
    this.cartDrawer?.classList.add('is-open');
    this.cartBackdrop?.classList.add('is-open');
  }

  openCheckout(orderItems) {
    this.cartDrawer?.classList.remove('is-open');
    this.checkoutPanel?.classList.add('is-open');
    this.cartBackdrop?.classList.add('is-open');

    if (this.checkoutForm) this.checkoutForm.hidden = false;
    if (this.checkoutSuccess) this.checkoutSuccess.hidden = true;

    const total = orderItems.reduce((sum, x) => sum + x.product.price * x.qty, 0);
    if (this.checkoutTotalEl) this.checkoutTotalEl.textContent = this._formatPrice(total);
    if (this.checkoutSummaryEl) {
      this.checkoutSummaryEl.innerHTML = orderItems
        .map(
          ({ product, qty }) =>
            `<div class="checkout__line"><span>${product.name} × ${qty}</span><span>${this._formatPrice(product.price * qty)}</span></div>`
        )
        .join('');
    }
  }

  closeAll() {
    this.cartDrawer?.classList.remove('is-open');
    this.checkoutPanel?.classList.remove('is-open');
    this.cartBackdrop?.classList.remove('is-open');
  }
}
