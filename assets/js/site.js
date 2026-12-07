/* Shared behaviour for every page: conversion tracking + header shadow.
   Events go to Google Analytics 4 (gtag) and Meta Pixel (fbq) when they are loaded. */
(function () {
  function track(gaEvent, params, pixelEvent) {
    params = params || {};
    params.page_path = location.pathname;
    try { if (typeof gtag === 'function') gtag('event', gaEvent, params); } catch (e) {}
    try { if (pixelEvent && typeof fbq === 'function') fbq('track', pixelEvent, params); } catch (e) {}
  }

  // WhatsApp and phone clicks (covers every button, the floating icon and footer links)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var label = (a.textContent || a.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    if (href.indexOf('https://wa.me/') === 0) {
      var room = '';
      try { var m = decodeURIComponent(href.split('text=')[1] || '').match(/Room:\s*([^\n]+)/); room = m ? m[1].trim() : ''; } catch (err) {}
      track('whatsapp_click', { link_text: label, room: room }, 'Contact');
    } else if (href.indexOf('tel:') === 0) {
      track('call_click', { link_text: label }, 'Contact');
    } else if (a.hasAttribute('data-enquiry-trigger')) {
      track('enquiry_open', { link_text: label });
    } else if (href.indexOf('maps.app.goo.gl') > -1 || href.indexOf('google.com/maps') > -1) {
      track('directions_click', { link_text: label }, 'FindLocation');
    }
  }, true);

  // Enquiry form submitted
  var form = document.getElementById('enquiry-form');
  if (form) {
    form.addEventListener('submit', function () {
      if (!form.checkValidity()) return;
      var room = form.querySelector('[name="entry.660916152"]');
      var type = form.querySelector('[name="entry.1952686436"]');
      track('generate_lead', {
        form: 'enquiry',
        room_preference: room ? room.value : '',
        room_type: type ? type.value : ''
      }, 'Lead');
    });
  }

  // Soft shadow under the sticky header once the page scrolls
  var header = document.querySelector('header');
  if (header) {
    var onScroll = function () { header.classList.toggle('jp-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();
