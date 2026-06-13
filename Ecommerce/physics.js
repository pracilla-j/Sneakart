// G-Gravity Store Physics & Interaction Engine

const gravityConfig = {
  active: false,          // Anti-gravity mode
  strength: 0.12,         // Upward acceleration
  wind: 0.04,             // Brownian random drift
  repulsionRadius: 180,   // Cursor push radius
  repulsionStrength: 0.6, // Mouse deflection force
  elasticity: 0.65,       // Bounce absorption
  damping: 0.98,          // Drag friction
  returnSpring: 0.08,     // Spring force back to card
  returnDamping: 0.85,    // Damping when returning to card
  maxVelocity: 12         // Speed limit
};

let mouseX = null;
let mouseY = null;
let isDraggingAny = false;
let physicsItems = [];
let cartCount = 0;

// Track global cursor position
window.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
  
  if (isDraggingAny) {
    checkCartHover();
  }
});

window.addEventListener('mouseleave', () => {
  mouseX = null;
  mouseY = null;
});

// Particles System for Background Gravity Wave
class FloatingParticle {
  constructor(canvas) {
    this.canvas = canvas;
    this.reset();
    this.y = Math.random() * canvas.height;
  }
  
  reset() {
    this.x = Math.random() * this.canvas.width;
    this.y = this.canvas.height + 20;
    this.size = Math.random() * 4 + 1;
    this.speed = Math.random() * 1.5 + 0.5;
    this.opacity = Math.random() * 0.4 + 0.1;
    this.drift = Math.random() * 0.5 - 0.25;
  }
  
  update(gravityActive) {
    if (gravityActive) {
      this.y -= this.speed * 1.2;
      this.x += this.drift;
    } else {
      this.y += this.speed * 0.3; // drift down slowly
      this.x += this.drift * 0.5;
    }
    
    if (this.y < -20 || this.y > this.canvas.height + 20 || this.x < -20 || this.x > this.canvas.width + 20) {
      this.reset();
    }
  }
  
  draw(ctx) {
    ctx.fillStyle = `rgba(108, 92, 231, ${this.opacity})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Product Physics Object
class ProductPhysics {
  constructor(cardElement, index) {
    this.card = cardElement;
    this.index = index;
    this.wrapper = cardElement.querySelector('.product-image-wrapper');
    this.shadow = cardElement.querySelector('.product-shadow');
    this.img = cardElement.querySelector('.product-img');
    
    // Physics variables (displacement relative to card center)
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.rotation = 0;
    this.vRotation = 0;
    
    this.mass = 1 + (index % 3) * 0.15; // slight weight difference
    this.isDragged = false;
    this.isAnimatingToCart = false;
    
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    
    this.setupEvents();
  }
  
  setupEvents() {
    const handleDragStart = (clientX, clientY) => {
      if (this.isAnimatingToCart) return;
      this.isDragged = true;
      isDraggingAny = true;
      
      const rect = this.wrapper.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      this.dragOffsetX = clientX - centerX;
      this.dragOffsetY = clientY - centerY;
      
      this.wrapper.style.transition = 'none';
      
      // Reveal cart dropzone
      const dropzone = document.querySelector('.cart-dropzone');
      if (dropzone) dropzone.classList.add('visible');
    };
    
    this.wrapper.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return; // Left click only
      e.preventDefault();
      handleDragStart(e.clientX, e.clientY);
    });
    
    this.wrapper.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      handleDragStart(touch.clientX, touch.clientY);
    }, { passive: false });
    
    // Global mouseup/touchend handles release
    window.addEventListener('mouseup', () => this.handleRelease());
    window.addEventListener('touchend', () => this.handleRelease());
  }
  
  handleRelease() {
    if (!this.isDragged) return;
    this.isDragged = false;
    isDraggingAny = false;
    
    const dropzone = document.querySelector('.cart-dropzone');
    if (dropzone) {
      dropzone.classList.remove('visible');
      
      if (dropzone.classList.contains('hover')) {
        dropzone.classList.remove('hover');
        this.addToCartFly();
        return;
      }
    }
  }
  
  addToCartFly() {
    this.isAnimatingToCart = true;
    
    const cartBtn = document.querySelector('.icon-btn[aria-label="Cart"]');
    const cartRect = cartBtn.getBoundingClientRect();
    const wrapperRect = this.wrapper.getBoundingClientRect();
    const parentRect = this.wrapper.parentElement.getBoundingClientRect();
    
    // Calculate final relative coordinates to meet cart icon center
    const targetX = cartRect.left + cartRect.width/2 - parentRect.left - parentRect.width/2;
    const targetY = cartRect.top + cartRect.height/2 - parentRect.top - parentRect.height/2;
    
    this.wrapper.style.transition = 'transform 0.8s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.8s ease';
    this.wrapper.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) scale(0.1) rotate(360deg)`;
    this.wrapper.style.opacity = '0';
    
    // Dim shadow immediately
    this.shadow.style.opacity = '0';
    this.shadow.style.transform = 'scale(0)';
    
    setTimeout(() => {
      // Increment Cart Count
      cartCount++;
      const countBadge = document.querySelector('.cart-count');
      if (countBadge) countBadge.textContent = cartCount;
      
      // Trigger Toast
      const title = this.card.querySelector('.product-title').textContent;
      showToast(`${title} added weightlessly to cart!`);
      
      // Reset after transition
      this.x = 0;
      this.y = 0;
      this.vx = 0;
      this.vy = 0;
      this.rotation = 0;
      this.vRotation = 0;
      
      this.wrapper.style.transition = 'none';
      this.wrapper.style.transform = 'translate3d(0, 0, 0) scale(1) rotate(0deg)';
      this.wrapper.style.opacity = '1';
      
      this.shadow.style.opacity = '1';
      this.shadow.style.transform = 'scale(1)';
      
      this.isAnimatingToCart = false;
    }, 800);
  }
  
  update() {
    if (this.isAnimatingToCart) return;
    
    if (this.isDragged) {
      const parentRect = this.wrapper.parentElement.getBoundingClientRect();
      const targetX = mouseX - parentRect.left - parentRect.width/2 - this.dragOffsetX;
      const targetY = mouseY - parentRect.top - parentRect.height/2 - this.dragOffsetY;
      
      // Smooth tracking to cursor
      this.vx = (targetX - this.x) * 0.25;
      this.vy = (targetY - this.y) * 0.25;
      
      this.x = targetX;
      this.y = targetY;
      
      // Rotation follows dragging direction
      const rotTarget = this.vx * 1.5;
      this.rotation += (rotTarget - this.rotation) * 0.1;
      this.vRotation = this.vx * 0.05;
    } else {
      if (gravityConfig.active) {
        // --- Anti-Gravity Physics ---
        // Upward floating force
        this.vy -= (gravityConfig.strength / this.mass);
        
        // Brownian wind drift
        this.vx += (Math.random() * 2 - 1) * gravityConfig.wind;
        this.vy += (Math.random() * 2 - 1) * gravityConfig.wind;
        
        // Mouse Repulsion Force
        if (mouseX !== null && mouseY !== null) {
          const wrapperRect = this.wrapper.getBoundingClientRect();
          const itemCenterX = wrapperRect.left + wrapperRect.width / 2;
          const itemCenterY = wrapperRect.top + wrapperRect.height / 2;
          
          const dx = itemCenterX - mouseX;
          const dy = itemCenterY - mouseY;
          const dist = Math.hypot(dx, dy);
          
          if (dist < gravityConfig.repulsionRadius) {
            const force = (1 - dist / gravityConfig.repulsionRadius) * gravityConfig.repulsionStrength;
            const angle = Math.atan2(dy, dx);
            this.vx += Math.cos(angle) * force;
            this.vy += Math.sin(angle) * force;
            this.vRotation += Math.cos(angle) * force * 0.2; // Add spin on mouse nudge
          }
        }
        
        // Apply velocity & damping
        this.vx *= gravityConfig.damping;
        this.vy *= gravityConfig.damping;
        this.vRotation *= 0.95;
        
        // Cap speed
        const speed = Math.hypot(this.vx, this.vy);
        if (speed > gravityConfig.maxVelocity) {
          this.vx = (this.vx / speed) * gravityConfig.maxVelocity;
          this.vy = (this.vy / speed) * gravityConfig.maxVelocity;
        }
        
        this.x += this.vx;
        this.y += this.vy;
        this.rotation += this.vRotation;
        
        // Bounding Check (bounce off viewport limits)
        const rect = this.wrapper.getBoundingClientRect();
        const elasticity = gravityConfig.elasticity;
        const topLimit = 100; // avoid navbar
        
        if (rect.left < 16) {
          this.x += 16 - rect.left;
          this.vx = -this.vx * elasticity;
          this.vRotation = -this.vRotation * 0.8;
        } else if (rect.right > window.innerWidth - 16) {
          this.x += (window.innerWidth - 16) - rect.right;
          this.vx = -this.vx * elasticity;
          this.vRotation = -this.vRotation * 0.8;
        }
        
        if (rect.top < topLimit) {
          this.y += topLimit - rect.top;
          this.vy = -this.vy * elasticity;
        } else if (rect.bottom > window.innerHeight - 20) {
          this.y += (window.innerHeight - 20) - rect.bottom;
          this.vy = -this.vy * elasticity;
        }
        
      } else {
        // --- Normal Gravity (Springing back home) ---
        // Restore to center (0, 0)
        const dx = 0 - this.x;
        const dy = 0 - this.y;
        const dr = 0 - this.rotation;
        
        this.vx += dx * gravityConfig.returnSpring;
        this.vy += dy * gravityConfig.returnSpring;
        this.vRotation += dr * gravityConfig.returnSpring;
        
        this.vx *= gravityConfig.returnDamping;
        this.vy *= gravityConfig.returnDamping;
        this.vRotation *= gravityConfig.returnDamping;
        
        this.x += this.vx;
        this.y += this.vy;
        this.rotation += this.vRotation;
      }
    }
    
    // Render translation and rotation
    this.wrapper.style.transform = `translate3d(${this.x}px, ${this.y}px, 0) rotate(${this.rotation}deg)`;
    
    // Dynamic Shadow scaling
    const height = -this.y; // positive height when floating up
    if (height > 0) {
      const shadowScale = Math.max(0.3, 1 - height * 0.002);
      const shadowBlur = Math.min(24, 6 + height * 0.06);
      const shadowOpacity = Math.max(0.05, 1 - height * 0.003);
      
      this.shadow.style.transform = `scale(${shadowScale})`;
      this.shadow.style.filter = `blur(${shadowBlur}px)`;
      this.shadow.style.opacity = shadowOpacity;
    } else {
      // Reset normal shadow
      this.shadow.style.transform = 'scale(1)';
      this.shadow.style.filter = 'blur(6px)';
      this.shadow.style.opacity = 1;
    }
  }
}

// Drag & Drop Cart Hover Checking
function checkCartHover() {
  const dropzone = document.querySelector('.cart-dropzone');
  if (!dropzone || !mouseX || !mouseY) return;
  
  const rect = dropzone.getBoundingClientRect();
  const inside = (
    mouseX >= rect.left &&
    mouseX <= rect.right &&
    mouseY >= rect.top &&
    mouseY <= rect.bottom
  );
  
  if (inside) {
    dropzone.classList.add('hover');
  } else {
    dropzone.classList.remove('hover');
  }
}

// Toast System
function showToast(message) {
  const container = document.querySelector('.toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  
  // Custom Toast Icon
  toast.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6C5CE7" stroke-width="2">
      <circle cx="12" cy="12" r="10"></circle>
      <polyline points="12 6 12 12 16 14"></polyline>
    </svg>
    <span>${message}</span>
  `;
  
  container.appendChild(toast);
  
  // Remove toast after duration
  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s forwards cubic-bezier(0.25, 0.8, 0.25, 1)';
    toast.addEventListener('animationend', () => toast.remove());
  }, 3000);
}

// CSS SlideOut Keyframe injection
const styleSheet = document.createElement("style");
styleSheet.innerText = `
  @keyframes slideOut {
    to { transform: translateX(120%); opacity: 0; }
  }
`;
document.head.appendChild(styleSheet);

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
  // 1. Setup physics items
  const cards = document.querySelectorAll('.product-card');
  cards.forEach((card, index) => {
    physicsItems.push(new ProductPhysics(card, index));
  });
  
  // 2. Setup Gravity Toggle Switch
  const gravityToggle = document.getElementById('gravityToggle');
  const indicator = document.querySelector('.gravity-indicator');
  
  gravityToggle.addEventListener('click', () => {
    gravityConfig.active = !gravityConfig.active;
    
    if (gravityConfig.active) {
      gravityToggle.classList.add('active');
      gravityToggle.querySelector('span').textContent = 'GRAVITY: ZERO';
      indicator.classList.add('active');
      indicator.innerHTML = '<span class="pulse-dot"></span>ANTIGRAVITY ACTIVE';
      showToast('Anti-Gravity fields activated! Products are weightless.');
    } else {
      gravityToggle.classList.remove('active');
      gravityToggle.querySelector('span').textContent = 'GRAVITY: NORMAL';
      indicator.classList.remove('active');
      indicator.innerHTML = 'GRAVITY STABLE';
      showToast('Gravity restored. Products returning to cards.');
    }
  });
  
  // 3. Setup Bottom Panel Controls
  const strengthSlider = document.getElementById('strengthSlider');
  const windSlider = document.getElementById('windSlider');
  
  strengthSlider.addEventListener('input', (e) => {
    gravityConfig.strength = parseFloat(e.target.value);
  });
  
  windSlider.addEventListener('input', (e) => {
    gravityConfig.wind = parseFloat(e.target.value);
  });
  
  // 4. Setup Theme Mode Toggle
  const themeToggle = document.getElementById('themeToggle');
  themeToggle.addEventListener('click', () => {
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    document.body.setAttribute('data-theme', isDark ? 'light' : 'dark');
    themeToggle.innerHTML = isDark ? `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
      </svg>
    ` : `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="5"></circle>
        <line x1="12" y1="1" x2="12" y2="3"></line>
        <line x1="12" y1="21" x2="12" y2="23"></line>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
        <line x1="1" y1="12" x2="3" y2="12"></line>
        <line x1="21" y1="12" x2="23" y2="12"></line>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
      </svg>
    `;
    showToast(`Theme switched to ${isDark ? 'Light' : 'Dark'} Mode.`);
  });
  
  // 5. Setup Floating Particles Canvas
  const canvas = document.getElementById('particleCanvas');
  const ctx = canvas.getContext('2d');
  
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  
  const particles = [];
  for (let i = 0; i < 40; i++) {
    particles.push(new FloatingParticle(canvas));
  }
  
  // Add direct Add to Cart buttons support
  const addCartBtns = document.querySelectorAll('.add-to-cart-btn');
  addCartBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      // Find matching physics item and trigger animation
      physicsItems[idx].addToCartFly();
    });
  });
  
  // 6. Main Physics Loop
  function tick() {
    // Update and draw background particles
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.update(gravityConfig.active);
      p.draw(ctx);
    });
    
    // Update products physics
    physicsItems.forEach(item => item.update());
    
    requestAnimationFrame(tick);
  }
  
  tick();
});
