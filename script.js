(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const toast = (message) => {
    const node = $('#toast');
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => node.classList.remove('show'), 2800);
  };

  // Mobile navigation
  const menuToggle = $('.menu-toggle');
  const mainNav = $('.main-nav');
  menuToggle.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  $$('.main-nav a').forEach(link => link.addEventListener('click', () => {
    mainNav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mainNav.classList.contains('open')) {
      mainNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.focus();
    }
  });

  // Service category filtering
  $$('.filter-btn').forEach(button => button.addEventListener('click', () => {
    $$('.filter-btn').forEach(item => item.classList.toggle('active', item === button));
    const category = button.dataset.filter;
    $$('.service-card').forEach(card => card.classList.toggle('hidden', category !== 'all' && card.dataset.category !== category));
  }));

  // Booking workflow — front-end demonstration only
  const bookingForm = $('#bookingForm');
  const steps = $$('.booking-step');
  let currentStep = 1;
  let selectedTime = '';
  const stepCount = $('#stepCount');
  const progressBar = $('#progressBar');
  const bookingDate = $('#bookingDate');
  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  bookingDate.min = localDate;
  bookingDate.value = localDate;

  function selected(name) {
    return $(`input[name="${name}"]:checked`, bookingForm);
  }
  function setStep(step) {
    currentStep = step;
    steps.forEach(el => el.classList.toggle('active', Number(el.dataset.step) === step));
    stepCount.textContent = `${String(step).padStart(2, '0')} / 04`;
    progressBar.style.width = `${step * 25}%`;
    if (step === 4) updateSummary();
  }
  function validateStep(step) {
    if (step === 1 && !selected('service')) { toast('Please choose a treatment to continue.'); return false; }
    if (step === 2 && !selected('specialist')) { toast('Please choose a specialist.'); return false; }
    if (step === 3) {
      if (!bookingDate.value || bookingDate.value < localDate) { toast('Please choose a valid future date.'); return false; }
      if (!selectedTime) { toast('Please choose an appointment time.'); return false; }
    }
    return true;
  }
  $$('.next-step').forEach(button => button.addEventListener('click', () => {
    if (validateStep(currentStep)) setStep(Math.min(4, currentStep + 1));
  }));
  $$('.back-step').forEach(button => button.addEventListener('click', () => setStep(Math.max(1, currentStep - 1))));

  // Quick-book buttons select the matching service and take visitors to booking.
  function startBooking(serviceName, price = null) {
    let radio = $$('input[name="service"]').find(input => input.value === serviceName);
    // Add a clearly labelled one-off option for a package or promotional treatment.
    if (!radio && price !== null) {
      const grid = $('#bookingServices');
      const card = document.createElement('label');
      card.className = 'choice-card';
      card.innerHTML = `<input type="radio" name="service" value="${escapeHTML(serviceName)}" data-price="${Number(price)}"><span class="choice-icon">✧</span><strong>${escapeHTML(serviceName)}</strong><small>Package · From $${Number(price)}</small>`;
      grid.appendChild(card);
      radio = $('input', card);
    }
    if (radio) radio.checked = true;
    selectedTime = '';
    $$('.time-slot').forEach(slot => slot.classList.remove('selected'));
    setStep(1);
    $('#bookingSuccess').hidden = true;
    bookingForm.hidden = false;
    document.querySelector('#booking').scrollIntoView({ behavior: 'smooth' });
  }
  $$('.service-book').forEach(button => button.addEventListener('click', () => startBooking(button.dataset.service)));
  $$('[data-book-offer]').forEach(button => button.addEventListener('click', () => startBooking('First Visit Signature Treatment', 55)));
  const packagePrices = { 'Fresh Start': 115, 'Slow Sunday': 220, 'Bridal Glow': 350 };
  $$('.package-book').forEach(button => button.addEventListener('click', () => {
    startBooking(button.dataset.package, packagePrices[button.dataset.package] || 0);
  }));

  $$('.time-slot').forEach((slot, index) => slot.addEventListener('click', () => {
    selectedTime = slot.textContent.trim();
    $$('.time-slot').forEach(item => item.classList.toggle('selected', item === slot));
  }));
  bookingDate.addEventListener('change', () => {
    selectedTime = '';
    $$('.time-slot').forEach(item => item.classList.remove('selected'));
    // Demonstration-only variation: two slots are marked unavailable on Sundays.
    const sunday = new Date(`${bookingDate.value}T12:00:00`).getDay() === 0;
    $$('.time-slot').forEach((slot, index) => {
      const unavailable = sunday && (index === 0 || index === 5);
      slot.classList.toggle('unavailable', unavailable);
      slot.disabled = unavailable;
    });
  });
  function updateSummary() {
    const service = selected('service');
    const specialist = selected('specialist');
    const price = service ? Number(service.dataset.price) : 0;
    const dateText = bookingDate.value ? new Date(`${bookingDate.value}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '';
    $('#bookingSummary').innerHTML = `<strong>Your visit summary</strong><br>${service?.value || '—'} · $${price}<br>${specialist?.value || 'First available'}<br>${dateText} · ${selectedTime || 'No time selected'}`;
  }
  function getBookings() {
    try { return JSON.parse(localStorage.getItem('lumiereDemoBookings') || '[]'); }
    catch { return []; }
  }
  function saveBookings(bookings) {
    try { localStorage.setItem('lumiereDemoBookings', JSON.stringify(bookings)); }
    catch { toast('Browser storage is unavailable. This booking may not persist.'); }
  }
  function renderBookings() {
    const container = $('#savedBookings');
    const bookings = getBookings();
    if (!bookings.length) {
      container.innerHTML = '<p class="empty-bookings">No demo bookings yet. Your next little escape could start here.</p>';
      return;
    }
    container.innerHTML = bookings.map(booking => `<article class="saved-booking"><div><strong>${escapeHTML(booking.service)}</strong><small>${escapeHTML(booking.dateLabel)} · ${escapeHTML(booking.time)} · ${escapeHTML(booking.specialist)}</small><small>Ref: ${escapeHTML(booking.reference)} · ${escapeHTML(booking.name)}</small></div><button class="cancel-booking" data-cancel="${escapeHTML(booking.reference)}">Cancel</button></article>`).join('');
    $$('[data-cancel]', container).forEach(button => button.addEventListener('click', () => {
      const remaining = getBookings().filter(item => item.reference !== button.dataset.cancel);
      saveBookings(remaining);
      renderBookings();
      toast('Demo booking cancelled on this device.');
    }));
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }
  bookingForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!validateStep(4)) return;
    const name = $('#guestName').value.trim();
    const email = $('#guestEmail').value.trim();
    const phone = $('#guestPhone').value.trim();
    if (!name || !email || !$('#guestEmail').checkValidity() || !phone) {
      toast('Please complete your name, valid email and phone number.');
      return;
    }
    const service = selected('service');
    const specialist = selected('specialist');
    const dateLabel = new Date(`${bookingDate.value}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const reference = `LM-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const booking = { reference, service: service.value, price: Number(service.dataset.price), specialist: specialist.value, date: bookingDate.value, dateLabel, time: selectedTime, name, email, phone, notes: $('#guestNotes').value.trim() };
    const bookings = getBookings();
    bookings.unshift(booking);
    saveBookings(bookings);
    bookingForm.hidden = true;
    $('#bookingSuccess').hidden = false;
    $('#successText').textContent = `${booking.service} with ${booking.specialist} is saved for ${booking.dateLabel} at ${booking.time}. A demo confirmation is shown here; no email or salon notification has been sent.`;
    $('#bookingReference').textContent = reference;
    renderBookings();
  });
  $('#newBooking').addEventListener('click', () => {
    bookingForm.reset();
    bookingDate.value = localDate;
    selectedTime = '';
    $$('.time-slot').forEach(slot => { slot.classList.remove('selected', 'unavailable'); slot.disabled = false; });
    $('#bookingSuccess').hidden = true;
    bookingForm.hidden = false;
    setStep(1);
  });
  renderBookings();

  // Gallery lightbox with keyboard and button navigation
  const galleryItems = $$('.gallery-item');
  const lightbox = $('#lightbox');
  const lightboxImage = $('img', lightbox);
  let galleryIndex = 0;
  function showGalleryImage(index) {
    galleryIndex = (index + galleryItems.length) % galleryItems.length;
    const item = galleryItems[galleryIndex];
    lightboxImage.src = item.dataset.full;
    lightboxImage.alt = $('img', item).alt;
    $('.lightbox-count', lightbox).textContent = `${String(galleryIndex + 1).padStart(2, '0')} / ${String(galleryItems.length).padStart(2, '0')}`;
  }
  function closeLightbox() { lightbox.hidden = true; document.body.style.overflow = ''; }
  galleryItems.forEach((item, index) => item.addEventListener('click', () => {
    showGalleryImage(index);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    $('.lightbox-close', lightbox).focus();
  }));
  $('.lightbox-close').addEventListener('click', closeLightbox);
  $('.lightbox-prev').addEventListener('click', () => showGalleryImage(galleryIndex - 1));
  $('.lightbox-next').addEventListener('click', () => showGalleryImage(galleryIndex + 1));
  lightbox.addEventListener('click', event => { if (event.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', event => {
    if (lightbox.hidden) return;
    if (event.key === 'Escape') closeLightbox();
    if (event.key === 'ArrowLeft') showGalleryImage(galleryIndex - 1);
    if (event.key === 'ArrowRight') showGalleryImage(galleryIndex + 1);
  });

  // Testimonial carousel
  const reviews = [
    ['“From the moment I walked in, everything felt calm and considered. I left feeling like the best version of myself.”', 'A SAMPLE GUEST · FIRST VISIT'],
    ['“The team listened to exactly what I wanted. The result felt effortless, personal and completely me.”', 'A SAMPLE GUEST · HAIR RITUAL'],
    ['“A little pocket of calm in a busy week. The attention to detail made the whole experience special.”', 'A SAMPLE GUEST · SPA VISIT']
  ];
  let reviewIndex = 0;
  function renderReview() {
    $('.review-quote').textContent = reviews[reviewIndex][0];
    $('.review-author').textContent = reviews[reviewIndex][1];
    $$('.review-dots button').forEach((dot, index) => dot.classList.toggle('active', index === reviewIndex));
  }
  function changeReview(direction) { reviewIndex = (reviewIndex + direction + reviews.length) % reviews.length; renderReview(); }
  $('.review-arrow.prev').addEventListener('click', () => changeReview(-1));
  $('.review-arrow.next').addEventListener('click', () => changeReview(1));
  $$('.review-dots button').forEach((dot, index) => dot.addEventListener('click', () => { reviewIndex = index; renderReview(); }));

  // Contact form: validate and give honest local-only feedback.
  $('#contactForm').addEventListener('submit', event => {
    event.preventDefault();
    const name = $('#contactName'), email = $('#contactEmail'), subject = $('#contactSubject'), message = $('#contactMessage');
    if (![name, email, subject, message].every(field => field.value.trim()) || !email.checkValidity()) {
      $('#contactFeedback').textContent = 'Please complete every field with a valid email address.';
      return;
    }
    $('#contactFeedback').textContent = `Thank you, ${name.value.trim()}. Your message passed demo validation, but has not been sent to an inbox.`;
    event.target.reset();
    toast('Your demo message is ready — no email was sent.');
  });

  // Newsletter demo: validate email locally without pretending to subscribe remotely.
  $('#newsletterForm').addEventListener('submit', event => {
    event.preventDefault();
    const email = $('#newsletterEmail');
    const feedback = $('#newsletterFeedback');
    if (!email.value.trim() || !email.checkValidity()) {
      feedback.textContent = 'Please enter a valid email address.';
      email.focus();
      return;
    }
    feedback.textContent = `Thanks — ${email.value.trim()} passed demo validation. No subscription was sent.`;
    event.target.reset();
    toast('Thanks for your interest — this is a local demo.');
  });

  // Reveal-on-scroll, with a graceful fallback for reduced motion / unsupported browsers.
  const revealTargets = $$('.section-heading, .intro-grid, .intro-image-wrap, .intro-stats, .service-card, .team-card, .offer-image, .offer-copy, .gallery-item, .package-card, .faq-list, .contact-form-wrap');
  revealTargets.forEach(el => el.classList.add('reveal'));
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    revealTargets.forEach(el => observer.observe(el));
  } else revealTargets.forEach(el => el.classList.add('visible'));
})();