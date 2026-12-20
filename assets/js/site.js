/* Shared behaviour for every page: conversion tracking + header shadow.
   Events go to Google Analytics 4 (gtag) and Meta Pixel (fbq) when they are loaded. */
(function () {
  function track(gaEvent, params, pixelEvent) {
    params = params || {};
    params.page_path = location.pathname;
    try { if (typeof gtag === 'function') gtag('event', gaEvent, params); } catch (e) {}
    try { if (pixelEvent && typeof fbq === 'function') fbq('track', pixelEvent, params); } catch (e) {}
  }

  // Google Ads conversion actions (fired on click, never on page load)
  var ADS = {
    whatsapp: 'AW-18646620385/NyOpCJnI4dAdEOGxs7tF',
    call: 'AW-18646620385/L_YGCJzI4dAdEOGxs7tF'
  };
  function adsConversion(sendTo) {
    try { if (typeof gtag === 'function') gtag('event', 'conversion', { send_to: sendTo }); } catch (e) {}
  }
  function isWhatsApp(href) {
    return /^https?:\/\/(wa\.me|(api\.|web\.)?whatsapp\.com)\//i.test(href) || /^whatsapp:/i.test(href);
  }

  // WhatsApp and phone clicks. One delegated listener in the capture phase, so it also
  // catches links added later (chat assistant) and target="_blank" links, and never
  // blocks or delays the link opening.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var label = (a.textContent || a.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    if (isWhatsApp(href)) {
      var room = '';
      try { var m = decodeURIComponent(href.split('text=')[1] || '').match(/Room:\s*([^\n]+)/); room = m ? m[1].trim() : ''; } catch (err) {}
      adsConversion(ADS.whatsapp);
      var waParams = { link_text: label, link_url: href.split('?')[0], contact_method: 'whatsapp', content_name: 'WhatsApp' };
      if (room) waParams.room = room; // only room cards / chat bookings name a room
      track('whatsapp_click', waParams, 'Contact');
      // The chat assistant's final "Send on WhatsApp" button is a completed enquiry
      if (a.hasAttribute('data-jp-lead')) {
        var leadParams = { form: 'chatbot' };
        if (room) leadParams.room = room;
        track('generate_lead', leadParams, 'Lead');
      }
    } else if (href.indexOf('tel:') === 0) {
      adsConversion(ADS.call);
      track('call_click', { link_text: label, link_url: href, contact_method: 'call', content_name: 'Phone call' }, 'Contact');
    } else if (a.hasAttribute('data-enquiry-trigger')) {
      track('enquiry_open', { link_text: label });
    } else if (href.indexOf('maps.app.goo.gl') > -1 || href.indexOf('google.com/maps') > -1) {
      track('directions_click', { link_text: label }, 'FindLocation');
    }
  }, true);

  // Enquiry form: count the lead only once it has actually been sent, i.e. when the
  // page's form script swaps the form for the "Thanks — we've got it!" message.
  // That happens once per page load (the form is hidden afterwards), so one lead per real submit.
  var form = document.getElementById('enquiry-form');
  var success = document.getElementById('enquiry-form-success');
  if (form && success && 'MutationObserver' in window) {
    var sent = false;
    new MutationObserver(function (list, obs) {
      if (sent || success.classList.contains('hidden')) return;
      sent = true;
      obs.disconnect();
      var params = { form: 'enquiry' };
      var room = form.querySelector('[name="entry.660916152"]');
      var type = form.querySelector('[name="entry.1952686436"]');
      if (room && room.value) params.room_preference = room.value;
      if (type && type.value) params.room_type = type.value;
      track('generate_lead', params, 'Lead');
    }).observe(success, { attributes: true, attributeFilter: ['class'] });
  }

  // Soft shadow under the sticky header once the page scrolls
  var header = document.querySelector('header');
  if (header) {
    var onScroll = function () { header.classList.toggle('jp-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
})();

/* WhatsApp chat assistant.
   Answers common questions using only facts published on this site, then hands the visitor
   to the real WhatsApp chat with their details pre-filled. It does not invent prices,
   availability or meal timings: those questions are passed to the team. */
(function () {
  var PHONE = '917840030136';
  var MAP = 'https://maps.app.goo.gl/LWB3Qem5ts7SF6bn8';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var store = window.sessionStorage;
  function sget(k) { try { return store.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { store.setItem(k, v); } catch (e) {} }
  function wa(msg) { return 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(msg); }
  function track(name, params) { try { if (typeof gtag === 'function') gtag('event', name, params || {}); } catch (e) {} }
  var page = (location.pathname.split('/').pop() || 'index').replace('.html', '') || 'index';

  var WA_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35zM12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88zm8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.31-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.49-8.41z"/></svg>';

  // ---------- answers (all taken from the site's own pages) ----------
  var A = {
    price: { q: 'What is the rent?', a: 'Rooms start at <b>₹8,499 a month</b> for 4 sharing, our lowest price.<br><br>We also have <b>A/C and Non-A/C</b> rooms in single, double and triple sharing. Tell us which one you want and we\'ll send you the current rate.<br><br>Electricity is included for Non-A/C rooms. For A/C rooms it\'s billed separately, based on usage. <a href="rooms-and-pricing.html">See all rooms</a>', next: ['deposit', 'visit', 'askprice'] },
    deposit: { q: 'Deposit and notice period?', a: 'To book you pay:<ul><li>one month\'s <b>security deposit</b></li><li>one month\'s <b>rent in advance</b></li></ul>For 4 sharing that\'s <b>₹16,998</b> in total. The notice period before vacating is <b>one month</b>.', next: ['visit', 'price', 'safety'] },
    safety: { q: 'Is it safe for girls?', a: 'Safety is the first thing parents ask about. Here\'s what\'s in place:<ul><li><b>Girls only</b>, with <b>female wardens</b> on site during posted hours</li><li><b>CCTV</b> covering the premises</li><li><b>Gated entry</b>, open 5:00 AM to 10:00 PM</li><li>All visitors <b>sign in</b> at the entry</li><li>Parents can reach the warden directly in an emergency</li></ul><a href="house-rules.html">Read the house rules</a>', next: ['timing', 'visit', 'food'] },
    timing: { q: 'Gate timings?', a: 'The gate is open from <b>5:00 AM to 10:00 PM</b>.<br><br>To see the PG, you can visit any day between <b>9:00 AM and 5:00 PM</b>.', next: ['visitors', 'visit', 'location'] },
    visitors: { q: 'Can parents visit?', a: 'Yes. Visitors sign in at the entry. For visiting hours and who may visit, ask us on WhatsApp and we\'ll explain the full policy.', next: ['visit', 'safety', 'human'] },
    food: { q: 'Food and facilities?', a: 'Here\'s what residents get:<ul><li>Home-style meals</li><li>High-speed WiFi</li><li>RO drinking water</li><li>Hot water (geyser)</li><li>Housekeeping for rooms and washrooms</li><li>Furnished rooms</li><li>A common area</li></ul>For the current <b>menu and meal timings</b>, laundry, or power backup, ask us on WhatsApp. <a href="amenities.html">All amenities</a>', next: ['askmenu', 'price', 'visit'] },
    location: { q: 'Where is it?', a: 'We\'re at <b>Pocket D, SFS Flats, Mayur Vihar Phase 3, Delhi 110096</b>.<br><br><a href="' + MAP + '" target="_blank" rel="noopener noreferrer">Get directions on Google Maps</a>', next: ['visit', 'timing', 'price'] }
  };
  var CHIPS = {
    price: 'Room prices', deposit: 'Deposit & notice', safety: 'Is it safe?', timing: 'Gate timings',
    visitors: 'Parent visits', food: 'Food & facilities', location: 'Location', visit: 'Plan a visit / book',
    human: 'Talk to a person', askprice: 'Get my room\'s price', askmenu: 'Ask for the menu', avail: 'Is a bed available?'
  };
  var MENU = ['visit', 'price', 'safety', 'food', 'location', 'timing', 'human'];

  var MATCH = [
    ['avail', /(availab|vacan|seat|bed (free|left)|khali|jagah|space)/i],
    ['deposit', /(deposit|advance|notice|security money|book(ing)? amount|token)/i],
    ['price', /(price|rent|cost|fee|charge|kitna|kiraya|paisa|budget|rate|₹|rs\.?|rupee|cheap|afford|single|double|triple|sharing|a\/?c)/i],
    ['timing', /(gate|timing|time|curfew|late|night|raat|close|open|band)/i],
    ['visitors', /(visitor|guest|parent|mummy|papa|father|mother|meet|milne)/i],
    ['safety', /(safe|safety|cctv|camera|secur|warden|guard|suraksh)/i],
    ['food', /(food|meal|khana|menu|breakfast|lunch|dinner|veg|wifi|internet|laundry|wash|clean|water|geyser|amenit|facilit|power|backup)/i],
    ['location', /(where|location|address|direction|map|metro|near|kaha|kahan|reach|distance)/i],
    ['visit', /(visit|see the|tour|dekh|come|aana|book|join|shift|move)/i],
    ['human', /(call|talk|person|human|owner|manager|number|contact|baat)/i],
    ['hi', /^(hi+|hello|hey|namaste|namaskar|hii+|good (morning|evening|afternoon))\b/i]
  ];

  // ---------- build the widget ----------
  var oldFloat = document.querySelectorAll('a.fixed[aria-label="Chat on WhatsApp"]');
  for (var i = 0; i < oldFloat.length; i++) oldFloat[i].style.display = 'none';

  var launch = document.createElement('button');
  launch.type = 'button';
  launch.className = 'jp-bot-launch' + (sget('jpBotSeen') ? ' is-seen' : '');
  launch.setAttribute('aria-label', 'Chat with Janki PG');
  launch.setAttribute('aria-expanded', 'false');
  launch.setAttribute('aria-controls', 'jp-bot');
  launch.innerHTML = '<span class="jp-bot-wa">' + WA_ICON.replace('width="20" height="20"', 'width="30" height="30"') + '</span><svg class="jp-bot-x" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span class="jp-bot-dot" aria-hidden="true">1</span>';

  var box = document.createElement('div');
  box.className = 'jp-bot';
  box.id = 'jp-bot';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-labelledby', 'jp-bot-title');
  box.innerHTML =
    '<div class="jp-bot-head"><span class="jp-bot-av" aria-hidden="true">J</span><div><p class="t" id="jp-bot-title">Janki PG</p><p class="s">Girls PG · usually replies within the hour</p></div>' +
    '<button type="button" class="jp-bot-close" aria-label="Close chat"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
    '<div class="jp-bot-log" role="log" aria-live="polite"></div>' +
    '<form class="jp-bot-form"><label for="jp-bot-in">Type your question</label><input id="jp-bot-in" type="text" autocomplete="off" maxlength="300" placeholder="Type a question…"><button type="submit" aria-label="Send"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z"/></svg></button></form>' +
    '<p class="jp-bot-foot">Instant answers here · real people on WhatsApp</p>';

  document.body.appendChild(box);
  document.body.appendChild(launch);
  var log = box.querySelector('.jp-bot-log');
  var form = box.querySelector('form');
  var input = box.querySelector('input');
  var started = false, busy = false, flow = null, lead = {};

  function scroll() { log.scrollTop = log.scrollHeight; }
  function bubble(who, html, isText) {
    var d = document.createElement('div');
    d.className = 'jp-bot-msg ' + who;
    if (isText) d.textContent = html; else d.innerHTML = html;
    log.appendChild(d); scroll();
    return d;
  }
  function clearChips() { var c = log.querySelectorAll('.jp-bot-chips'); for (var i = 0; i < c.length; i++) c[i].remove(); }
  function chips(list) {
    clearChips();
    var row = document.createElement('div');
    row.className = 'jp-bot-chips';
    list.forEach(function (it) {
      var id = typeof it === 'string' ? it : it.id;
      var label = typeof it === 'string' ? CHIPS[it] : it.label;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'jp-bot-chip' + (id === 'human' || id === 'askprice' || id === 'askmenu' ? ' wa' : '');
      b.textContent = label;
      b.addEventListener('click', function () { pick(id, label); });
      row.appendChild(b);
    });
    log.appendChild(row); scroll();
  }
  // bot "types" before each reply
  function say(html, then) {
    busy = true;
    var t = document.createElement('div');
    t.className = 'jp-bot-typing';
    t.setAttribute('aria-label', 'Janki PG is typing');
    t.innerHTML = '<i></i><i></i><i></i>';
    log.appendChild(t); scroll();
    var wait = reduce ? 150 : Math.min(1300, 450 + html.replace(/<[^>]+>/g, '').length * 4);
    setTimeout(function () { t.remove(); bubble('bot', html); busy = false; if (then) then(); }, wait);
  }
  function sendLink(msg, label, isLead) {
    return '<a class="jp-bot-send" href="' + wa(msg) + '"' + (isLead ? ' data-jp-lead' : '') + ' target="_blank" rel="noopener noreferrer">' + WA_ICON + (label || 'Continue on WhatsApp') + '</a>';
  }

  function greet() {
    var intro = {
      'rooms-and-pricing': 'Hi! 👋 Want the exact price for a room, or help choosing between A/C and Non-A/C?',
      'house-rules': 'Hi! 👋 Any questions about safety, gate timings or visitors? Ask me.',
      'contact': 'Hi! 👋 Want directions, or to plan a visit to the PG?',
      'gallery': 'Hi! 👋 Liked the rooms? I can help you plan a visit or check prices.'
    }[page] || 'Hi! 👋 I\'m the Janki PG assistant. I can answer questions about rooms, prices, safety and food straight away.';
    say(intro, function () { say('What would you like to know?', function () { chips(MENU); }); });
  }

  function answer(id) {
    if (id === 'hi') { say('Hello! 😊 How can I help?', function () { chips(MENU); }); return; }
    if (id === 'visit') { startFlow(); return; }
    if (id === 'avail') {
      say('Beds open up every month, so the team confirms availability for you. Answer a few quick questions and I\'ll send them your details.', function () { startFlow(true); });
      return;
    }
    if (id === 'human') {
      say('Sure. Message us on WhatsApp, or call <a href="tel:+917840030136">+91 78400 30136</a> (9 AM to 5 PM).<br>' + sendLink('Hi, I\'m interested in Janki PG. I have a few questions.'), function () { chips(['visit', 'price', 'safety']); });
      return;
    }
    if (id === 'askprice') {
      say('Tap below and tell us which room you\'re interested in. We\'ll reply with the current rate.<br>' + sendLink('Hi, I\'m interested in Janki PG. Could you share the current price for '), function () { chips(['visit', 'deposit', 'safety']); });
      return;
    }
    if (id === 'askmenu') {
      say('Tap below and we\'ll send you the current menu and meal timings.<br>' + sendLink('Hi, could you share the current menu and meal timings at Janki PG?'), function () { chips(['price', 'visit', 'safety']); });
      return;
    }
    var t = A[id];
    if (!t) return;
    say(t.a, function () { chips(t.next.concat(['human']).filter(function (v, i, s) { return s.indexOf(v) === i; })); });
  }

  // ---------- guided "plan a visit / book" flow ----------
  var STEPS = [
    { key: 'name', ask: 'Lovely! What\'s your name?', input: true },
    { key: 'who', ask: function () { return 'Nice to meet you, <b>' + esc(lead.name) + '</b>. Who is the room for?'; }, options: ['For me (student)', 'For me (working)', 'For my daughter', 'Someone else'] },
    { key: 'room', ask: 'Which room are you looking at?', options: ['4 Sharing (from ₹8,499)', 'Triple Sharing', 'Double Sharing', 'Single', 'Not sure yet'] },
    { key: 'type', ask: 'A/C or Non-A/C?', options: ['A/C', 'Non-A/C', 'No preference'], skip: function () { return /^4 Sharing|Not sure/.test(lead.room); } },
    { key: 'when', ask: 'When would you like to move in?', options: ['This month', 'Next month', 'In 2–3 months', 'Just visiting for now'] }
  ];
  function esc(s) { var d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; }
  function startFlow(fromAvail) { flow = { i: 0, avail: !!fromAvail }; lead = {}; track('chatbot_flow_start', { page_path: location.pathname }); nextStep(); }
  function nextStep() {
    while (flow.i < STEPS.length && STEPS[flow.i].skip && STEPS[flow.i].skip()) flow.i++;
    if (flow.i >= STEPS.length) { finish(); return; }
    var s = STEPS[flow.i];
    var q = typeof s.ask === 'function' ? s.ask() : s.ask;
    say(q, function () {
      if (s.options) chips(s.options.map(function (o) { return { id: 'opt:' + o, label: o }; }));
      else { clearChips(); input.placeholder = 'Type your name…'; input.focus(); }
    });
  }
  function takeStep(value) {
    var s = STEPS[flow.i];
    lead[s.key] = value.trim().slice(0, 60);
    input.placeholder = 'Type a question…';
    flow.i++;
    nextStep();
  }
  function finish() {
    var room = lead.room.replace(/ \(from ₹8,499\)/, '');
    var roomLine = /Not sure/.test(room) ? 'Not decided yet' : ((lead.type && lead.type !== 'No preference' ? lead.type + ' ' : '') + room);
    var whoText = { 'For me (student)': 'I\'m a student', 'For me (working)': 'I\'m a working professional', 'For my daughter': 'I\'m looking for my daughter', 'Someone else': 'I\'m asking for someone else' }[lead.who] || lead.who;
    var visitOnly = /Just visiting/.test(lead.when);
    var msg = 'Hi, I\'m ' + lead.name + '. ' + whoText + ' and I\'m interested in Janki PG.\n' +
      'Room: ' + roomLine + '\n' +
      'Move-in: ' + lead.when + '\n' +
      (visitOnly ? 'I\'d like to visit and see the rooms first.' : (flow.avail ? 'Is a bed available?' : 'Please share availability and when I can visit.'));
    track('chatbot_lead', { room: roomLine, move_in: lead.when, who: lead.who, page_path: location.pathname });
    flow = null;
    say('Thanks, ' + esc(lead.name) + '! Here\'s your message. Tap to send it on WhatsApp and the team will reply, usually within the hour.<br><br><span style="white-space:pre-line;color:#4b5250">' + esc(msg) + '</span><br>' + sendLink(msg, 'Send on WhatsApp', true), function () {
      say('You can visit any day between <b>9 AM and 5 PM</b>. Anything else?', function () { chips(['deposit', 'safety', 'location', 'food']); });
    });
  }

  function pick(id, label) {
    if (busy) return;
    clearChips();
    bubble('me', label, true);
    if (id.indexOf('opt:') === 0) { takeStep(id.slice(4)); return; }
    flow = null;
    track('chatbot_question', { topic: id, page_path: location.pathname });
    answer(id);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text || busy) return;
    input.value = '';
    clearChips();
    bubble('me', text, true);
    if (flow) { takeStep(text); return; }
    var hit = null;
    for (var i = 0; i < MATCH.length; i++) if (MATCH[i][1].test(text)) { hit = MATCH[i][0]; break; }
    track('chatbot_question', { topic: hit || 'unmatched', page_path: location.pathname });
    if (hit) { answer(hit); return; }
    say('Good question. The team can answer that best, so I\'ve put it in a message for you:<br>' + sendLink('Hi, I have a question about Janki PG: ' + text, 'Ask on WhatsApp'), function () { chips(MENU); });
  });

  // ---------- open / close ----------
  var teaser = null;
  function hideTeaser() { if (teaser) { teaser.remove(); teaser = null; } }
  function open() {
    hideTeaser();
    box.hidden = false;
    launch.setAttribute('aria-expanded', 'true');
    launch.setAttribute('aria-label', 'Close chat');
    launch.classList.add('is-seen');
    sset('jpBotSeen', '1');
    if (!started) { started = true; track('chatbot_open', { page_path: location.pathname }); greet(); }
    if (window.matchMedia('(pointer: fine)').matches) setTimeout(function () { input.focus(); }, 50);
    else box.querySelector('.jp-bot-close').focus();
  }
  function close() {
    box.hidden = true;
    launch.setAttribute('aria-expanded', 'false');
    launch.setAttribute('aria-label', 'Chat with Janki PG');
    launch.focus();
  }
  launch.addEventListener('click', function () { box.hidden ? open() : close(); });
  box.querySelector('.jp-bot-close').addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) close(); });

  // A small nudge once per visit, after the visitor has had time to look around
  if (!sget('jpBotTeased')) {
    setTimeout(function () {
      if (!box.hidden || started) return;
      sset('jpBotTeased', '1');
      teaser = document.createElement('div');
      teaser.className = 'jp-bot-teaser';
      teaser.innerHTML = 'Hi 👋 Questions about rooms, rent or safety? <b>Ask me, I reply instantly.</b><button type="button" aria-label="Dismiss">×</button>';
      teaser.addEventListener('click', function (e) { if (e.target.tagName === 'BUTTON') { hideTeaser(); return; } open(); });
      document.body.appendChild(teaser);
      setTimeout(hideTeaser, 12000);
    }, 9000);
  }
})();
