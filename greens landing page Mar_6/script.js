/* ============================================================
   GREENS AI SELENIUM — Landing Page Script
   - Lead gate form + blur unlock
   - Google Sheets via Apps Script webhook
   - Testimonial slider (auto + manual)
   - Meta Pixel lead event
   ============================================================ */

// ---- CONFIG: Replace with your deployed Google Apps Script URL ----
const SHEET_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycb5TmhyhKINIXFr8MBAIFVHKHFmBKxbAj7-Pi8xpbm5D4R7u30u8o5FB5y1qepoCOE/exec';

// ---- SLIDER STATE ----
let currentSlide = 0;
let autoSlideTimer = null;
const SLIDE_INTERVAL = 5000;
let slidesPerView = getSlidesPerView();

function getSlidesPerView() {
    return window.innerWidth < 700 ? 1 : window.innerWidth < 1000 ? 2 : 3;
}

function initSlider() {
    const track = document.getElementById('testimonialTrack');
    const dots = document.getElementById('sliderDots');
    if (!track || !dots) return;

    const cards = track.querySelectorAll('.testimonial-card');
    const totalSlides = Math.ceil(cards.length / slidesPerView);

    // Build dots
    dots.innerHTML = '';
    for (let i = 0; i < totalSlides; i++) {
        const dot = document.createElement('button');
        dot.className = 'dot' + (i === 0 ? ' active' : '');
        dot.setAttribute('aria-label', 'Slide ' + (i + 1));
        dot.onclick = () => goToSlide(i);
        dots.appendChild(dot);
    }

    updateSlider();
    startAutoSlide();
}

function updateSlider() {
    const track = document.getElementById('testimonialTrack');
    const cards = track.querySelectorAll('.testimonial-card');
    const totalSlides = Math.ceil(cards.length / slidesPerView);
    const dots = document.querySelectorAll('.dot');

    currentSlide = Math.max(0, Math.min(currentSlide, totalSlides - 1));

    const cardWidth = cards[0] ? cards[0].offsetWidth + 20 : 300;
    const offset = currentSlide * slidesPerView * cardWidth;
    track.style.transform = `translateX(-${offset}px)`;

    dots.forEach((d, i) => d.classList.toggle('active', i === currentSlide));
}

function slide(dir) {
    const track = document.getElementById('testimonialTrack');
    const cards = track.querySelectorAll('.testimonial-card');
    const totalSlides = Math.ceil(cards.length / slidesPerView);
    currentSlide = (currentSlide + dir + totalSlides) % totalSlides;
    updateSlider();
    resetAutoSlide();
}

function goToSlide(idx) {
    currentSlide = idx;
    updateSlider();
    resetAutoSlide();
}

function startAutoSlide() {
    autoSlideTimer = setInterval(() => {
        const track = document.getElementById('testimonialTrack');
        const cards = track.querySelectorAll('.testimonial-card');
        const totalSlides = Math.ceil(cards.length / slidesPerView);
        currentSlide = (currentSlide + 1) % totalSlides;
        updateSlider();
    }, SLIDE_INTERVAL);
}

function resetAutoSlide() {
    clearInterval(autoSlideTimer);
    startAutoSlide();
}

// ---- LEAD GATE FORM ----
async function handleFormSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('fname').value.trim();
    const phone = document.getElementById('fphone').value.trim();
    const email = document.getElementById('femail').value.trim();
    const exp = document.getElementById('fexp').value;
    const errorEl = document.getElementById('formError');
    const btnText = document.getElementById('btnText');
    const btnLoader = document.getElementById('btnLoader');
    const submitBtn = document.getElementById('submitBtn');

    // Basic validation
    errorEl.style.display = 'none';
    if (!name || !phone || !email || !exp) {
        errorEl.textContent = 'Please fill in all fields before unlocking course details.';
        errorEl.style.display = 'block';
        return;
    }
    if (!/^\+?[\d\s\-]{7,15}$/.test(phone)) {
        errorEl.textContent = 'Please enter a valid phone number.';
        errorEl.style.display = 'block';
        return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errorEl.textContent = 'Please enter a valid email address.';
        errorEl.style.display = 'block';
        return;
    }

    // Show loader
    btnText.style.display = 'none';
    btnLoader.style.display = 'inline';
    submitBtn.disabled = true;

    // Submit to Google Sheets
    try {
        if (SHEET_WEBHOOK_URL && SHEET_WEBHOOK_URL !== 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL') {
            const formElement = document.getElementById('leadForm');
            const formData = new FormData(formElement);

            await fetch(SHEET_WEBHOOK_URL, {
                method: 'POST',
                body: formData
            })
                .then(res => res.text())
                .then(data => {
                    console.log('Lead captured');
                });
        }
    } catch (err) {
        console.warn('Webhook failed:', err);
        // Don't block the user — allow unlock even if webhook fails
    }

    // Fire Meta Pixel Lead event
    if (typeof fbq === 'function') {
        fbq('track', 'Lead', {
            content_name: 'AI Selenium Automation Course',
            content_category: 'Test Automation Training',
            value: 20000,
            currency: 'INR'
        });
    }

    // Store lead locally
    try {
        localStorage.setItem('greens_lead_submitted', 'true');
        localStorage.setItem('greens_lead_name', name);
    } catch (_) { }

    // Unlock page
    unlockPage(name);
}

function unlockPage(name) {
    // Hide lead gate
    const gate = document.getElementById('leadGate');
    if (gate) {
        gate.style.animation = 'fadeOut 0.4s ease forwards';
        setTimeout(() => { gate.style.display = 'none'; }, 400);
    }

    // Remove blur
    const content = document.getElementById('pageContent');
    if (content) {
        content.classList.remove('blurred');
        content.style.filter = 'none';
        content.style.pointerEvents = 'auto';
    }

    // Show success toast
    showSuccessToast(name);

    // Initialize slider now that content is visible
    setTimeout(initSlider, 300);

    // Scroll to hero
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showSuccessToast(name) {
    const toast = document.createElement('div');
    toast.style.cssText = `
    position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
    background: linear-gradient(135deg, #2d5a50, #45a87a);
    color: white; padding: 14px 24px; border-radius: 12px;
    font-family: Inter, sans-serif; font-size: 0.95rem; font-weight: 600;
    box-shadow: 0 8px 30px rgba(0,0,0,0.3); z-index: 10000;
    animation: slideUpToast 0.4s ease; white-space: nowrap;
  `;
    const firstName = name.split(' ')[0];
    toast.textContent = `🎉 Welcome, ${firstName}! Course details are now unlocked.`;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.5s';
        setTimeout(() => toast.remove(), 600);
    }, 4000);
}

// ---- SMOOTH SCROLL for anchor links ----
document.addEventListener('click', function (e) {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.querySelector(link.getAttribute('href'));
    if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
});

// ---- RESIZE handler ----
window.addEventListener('resize', () => {
    const newSPV = getSlidesPerView();
    if (newSPV !== slidesPerView) {
        slidesPerView = newSPV;
        currentSlide = 0;
        initSlider();
    }
});

// ---- SCROLL REVEAL (light animation on scroll) ----
function setupScrollReveal() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.stat-card, .problem-card, .module-card, .why-card, .highlight-item, .intro-card').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        observer.observe(el);
    });
}

// ---- INIT ----
document.addEventListener('DOMContentLoaded', function () {
    // Check if lead already submitted (from previous session)
    try {
        if (localStorage.getItem('greens_lead_submitted') === 'true') {
            const name = localStorage.getItem('greens_lead_name') || '';
            unlockPage(name);
            return;
        }
    } catch (_) { }

    // Set up scroll reveal (won't animate if blurred, but ready for after unlock)
    setupScrollReveal();

    // Add CSS for fade-out animation
    const style = document.createElement('style');
    style.textContent = `
    @keyframes fadeOut { to { opacity: 0; transform: scale(0.95); } }
    @keyframes slideUpToast { from { opacity: 0; transform: translateX(-50%) translateY(20px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
  `;
    document.head.appendChild(style);
});
