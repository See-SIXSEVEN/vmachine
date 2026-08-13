/**
 * Animation Helper Module for Smart Vending Machine Simulator
 */

const VendingAnimations = {
  setLedState(state) {
    const led = document.getElementById('machine-led');
    if (!led) return;
    led.className = 'led-indicator ' + state;
  },

  updateDigitalDisplay(text) {
    const display = document.getElementById('digital-display-text');
    if (!display) return;
    display.textContent = text;
  },

  highlightShowcaseProduct(productId) {
    document.querySelectorAll('.showcase-slot').forEach(slot => {
      if (slot.dataset.productId === productId) {
        slot.classList.add('selected');
      } else {
        slot.classList.remove('selected');
      }
    });
  },

  clearShowcaseHighlight() {
    document.querySelectorAll('.showcase-slot').forEach(slot => {
      slot.classList.remove('selected');
    });
  },

  dispenseItem(product, success) {
    const slot = document.getElementById('dispense-slot');
    if (!slot) return;

    if (!success || !product) {
      slot.innerHTML = `
        <div style="color: var(--danger); font-weight: 700; font-family: var(--font-mono); font-size: 0.9rem;">
          ❌ ไม่จ่ายสินค้า (INSUFFICIENT)
        </div>
      `;
      return;
    }

    slot.innerHTML = `
      <div class="dispense-item">
        <span class="item-icon">${product.icon}</span>
        <span class="item-name">${product.name}</span>
      </div>
    `;

    if (window.soundFx) {
      window.soundFx.playDrop();
    }
  },

  clearDispenseSlot() {
    const slot = document.getElementById('dispense-slot');
    if (slot) {
      slot.innerHTML = `
        <div style="color: var(--text-muted); font-size: 0.8rem;">
          [ ช่องรับสินค้า ]
        </div>
      `;
    }
  }
};

window.VendingAnimations = VendingAnimations;
