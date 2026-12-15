<script>
  import { GOOGLE_SHEET_API_URL } from './lib/config.js';

  let page = $state('home');
  let requestName = $state('');
  let requestPhone = $state('');
  let requestItem = $state('');
  let requestDetails = $state('');
  let requestSent = $state(false);
  let requestLoading = $state(false);
  let requestError = $state('');
  let orderId = $state('');
  let phone = $state('');
  let loading = $state(false);
  let error = $state('');
  let order = $state(null);

  const steps = ['Order received', 'Design & approval', 'In production', 'Quality check', 'Ready / dispatched'];
  const services = [
    { no: '01', title: 'Bespoke packaging', copy: 'Custom boxes and packaging shaped around the character of your product.', tag: 'Packaging' },
    { no: '02', title: 'Branding essentials', copy: 'Labels, stickers, tags and inserts that make every detail feel considered.', tag: 'Print & identity' },
    { no: '03', title: 'Wedding & gifting', copy: 'Invitations, keepsake boxes and thoughtful details for meaningful moments.', tag: 'Celebrations' }
  ];

  function goTo(next) {
    page = next;
    error = '';
    order = null;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    history.replaceState({}, '', next === 'track' ? '#track-order' : next === 'request' ? '#request-order' : '#home');
  }

  async function trackOrder() {
    error = '';
    order = null;
    if (!orderId.trim() || !phone.trim()) {
      error = 'Enter both your order ID and phone number to continue.';
      return;
    }
    loading = true;
    try {
      if (!GOOGLE_SHEET_API_URL) {
        // Demo mode helps preview the interface. Replace the config URL to use live data.
        await new Promise((resolve) => setTimeout(resolve, 650));
        if (orderId.trim().toUpperCase() === 'SS-1024' && phone.trim().replace(/\D/g, '').slice(-10) === '9876543210') {
          order = { orderId: 'SS-1024', customer: 'Aarav', item: 'Custom product boxes · 500 pcs', status: 'In production', updatedAt: '15 Dec 2026, 4:30 PM', expected: '20 Dec 2026', note: 'Your boxes are currently being produced. We’ll update this page after quality check.' };
        } else {
          error = 'We couldn’t find an order matching those details. Please check your order ID and phone number.';
        }
      } else {
        const url = new URL(GOOGLE_SHEET_API_URL);
        url.searchParams.set('orderId', orderId.trim());
        url.searchParams.set('phone', phone.trim());
        const response = await fetch(url.toString());
        if (!response.ok) throw new Error('The order service is temporarily unavailable. Please try again.');
        const data = await response.json();
        if (!data.ok) throw new Error(data.message || 'No matching order was found.');
        order = data.order;
      }
    } catch (e) {
      error = e.message || 'Something went wrong. Please try again.';
    } finally {
      loading = false;
    }
  }


  async function submitRequest() {
    requestError = '';
    requestSent = false;
    if (!requestName.trim() || !requestPhone.trim() || !requestItem.trim()) {
      requestError = 'Please enter your name, phone number and what you would like us to make.';
      return;
    }
    if (!/^\+?[0-9\s()-]{10,16}$/.test(requestPhone.trim())) {
      requestError = 'Please enter a valid phone number.';
      return;
    }
    if (!GOOGLE_SHEET_API_URL) {
      requestError = 'The order request form is not connected yet. Add your Google Apps Script URL in src/lib/config.js first.';
      return;
    }
    requestLoading = true;
    try {
      const body = new URLSearchParams({ customer: requestName.trim(), phone: requestPhone.trim(), item: requestItem.trim(), details: requestDetails.trim() });
      await fetch(GOOGLE_SHEET_API_URL, { method: 'POST', mode: 'no-cors', body });
      // Apps Script cross-origin POST responses are opaque in browsers; show a submission acknowledgement.
      requestSent = true;
      requestName = ''; requestPhone = ''; requestItem = ''; requestDetails = '';
    } catch (e) {
      requestError = e.message || 'Something went wrong. Please try again.';
    } finally { requestLoading = false; }
  }

  function stepIndex(status) {
    const s = String(status || '').toLowerCase();
    if (s.includes('received') || s.includes('confirmed') || s.includes('pending')) return 0;
    if (s.includes('design') || s.includes('approval') || s.includes('artwork')) return 1;
    if (s.includes('production') || s.includes('printing') || s.includes('processing')) return 2;
    if (s.includes('quality') || s.includes('checking')) return 3;
    if (s.includes('ready') || s.includes('dispatch') || s.includes('deliver')) return 4;
    return -1;
  }

  function formatStatus(status) {
    return String(status || '').replaceAll('_', ' ');
  }
</script>

<svelte:head>
  <title>{page === 'track' ? 'Track your order — Sembang Studio' : page === 'request' ? 'Start an order — Sembang Studio' : 'Sembang Studio — Made to be remembered'}</title>
</svelte:head>

<header class="site-header">
  <button class="wordmark" onclick={() => goTo('home')} aria-label="Sembang Studio home">SEMBANG<span>STUDIO</span><i>®</i></button>
  <nav aria-label="Main navigation">
    <button class:active={page === 'home'} onclick={() => goTo('home')}>Home</button>
    <a href="#services" onclick={(e) => { e.preventDefault(); goTo('home'); setTimeout(() => document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' }), 30); }}>What we do</a>
    <button class:active={page === 'track'} onclick={() => goTo('track')}>Track order <span class="nav-arrow">↗</span></button>
    <button class:active={page === 'request'} onclick={() => goTo('request')}>Start an order</button>
  </nav>
  <a class="header-contact" href="mailto:hello@sembangstudio.com">Let’s talk <span>↗</span></a>
</header>

{#if page === 'home'}
  <main>
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow"><span class="eyebrow-dot"></span> CREATIVE PACKAGING STUDIO · IMPHAL, INDIA</p>
        <h1>Good things<br />deserve a <em>great</em><br />first impression.</h1>
        <p class="hero-desc">We turn thoughtful ideas into packaging and print experiences people remember. Designed with intention. Made with care.</p>
        <div class="hero-actions">
          <button class="button-dark" onclick={() => goTo('request')}>Start a project <span>↗</span></button>
          <button class="text-link" onclick={() => goTo('track')}>Track an order <span>→</span></button>
        </div>
        <div class="hero-foot"><span>DESIGN · PRINT · EXPERIENCE</span><span>01 / 03</span></div>
      </div>
      <div class="hero-visual" aria-label="Packaging and printed brand materials">
        <div class="visual-label label-top">THE ART OF<br />PRESENTATION</div>
        <div class="pack pack-back"><span>SEMBANG<br />STUDIO</span><small>MADE WITH INTENTION</small></div>
        <div class="pack pack-front"><div class="sun-mark">S.</div><span>GOOD THINGS<br />COME WRAPPED.</span><small>EST. WITH PURPOSE</small></div>
        <div class="paper paper-one"></div><div class="paper paper-two"></div>
        <div class="visual-stamp">A LITTLE<br />MORE<br /><b>THOUGHTFUL.</b></div>
        <div class="visual-label label-bottom">FORM MEETS<br />FUNCTION — ALWAYS.</div>
      </div>
    </section>

    <section class="intro-strip"><span>01 — OUR APPROACH</span><p>Not just packaging. <em>A feeling that begins before the product does.</em></p><span>SCROLL TO EXPLORE ↓</span></section>

    <section class="services section-pad" id="services">
      <div class="section-heading"><div><p class="eyebrow">WHAT WE MAKE</p><h2>Made for the<br /><em>moment it matters.</em></h2></div><p class="section-note">From the first sketch to the final fold, we bring ideas to life through considered design and quality production.</p></div>
      <div class="service-list">
        {#each services as service}
          <article class="service-row"><span class="service-no">{service.no}</span><div class="service-main"><h3>{service.title}</h3><p>{service.copy}</p></div><span class="service-tag">{service.tag}</span><span class="service-arrow">↗</span></article>
        {/each}
      </div>
    </section>

    <section class="work-band"><div><p class="eyebrow">THE DETAILS MAKE THE DIFFERENCE</p><h2>Built to be held.<br /><em>Made to be remembered.</em></h2><p>Every material, finish and little detail has a purpose. Let’s make something worth keeping.</p><button class="button-light" onclick={() => goTo('request')}>Tell us what you’re imagining <span>↗</span></button></div><div class="work-art"><div class="circle circle-a">S</div><div class="circle circle-b">STUDIO<br />SEMBANG</div><div class="work-caption">A GOOD IDEA<br />DESERVES GOOD FORM.</div></div></section>

    <section class="track-cta"><div><p class="eyebrow">ALREADY PLACED AN ORDER?</p><h2>Your order,<br /><em>one step away.</em></h2></div><div class="track-cta-right"><p>Stay in the loop. Check your latest order progress anytime with your order ID and registered phone number.</p><button class="button-dark" onclick={() => goTo('track')}>Track your order <span>↗</span></button></div></section>
  </main>
{:else if page === 'request'}
  <main class="tracker-page request-page">
    <div class="tracker-top"><p class="eyebrow"><span class="eyebrow-dot"></span> NEW PROJECT ENQUIRY</p><span>STEP 01 — REQUEST</span></div>
    <section class="tracker-layout">
      <div class="tracker-intro"><p class="eyebrow">LET’S MAKE SOMETHING GOOD</p><h1>Tell us what<br /><em>you have in mind.</em></h1><p>Share a few details about your project. Our team will review your request and contact you to confirm the details, pricing and timeline.</p><div class="tracker-aside">WHAT HAPPENS NEXT?<br />We review your request → confirm it with you → issue your Order ID.</div></div>
      <div class="tracker-card"><div class="card-top"><span>PROJECT REQUEST</span><span>NO PAYMENT REQUIRED</span></div><h2>Start an order</h2><p class="form-intro">Your order is not confirmed until our team approves it.</p>
        {#if requestSent}<div class="request-success"><b>Thank you — your request is in.</b><p>We’ve received your enquiry. Sembang Studio will contact you to confirm the details. Your Order ID will be generated only after confirmation and shared with you on WhatsApp.</p><button class="button-dark" onclick={() => goTo('home')}>Back to studio <span>↗</span></button></div>{:else}
        <form onsubmit={(e) => { e.preventDefault(); submitRequest(); }}>
          <label for="request-name">YOUR NAME</label><input id="request-name" bind:value={requestName} placeholder="Full name" autocomplete="name" />
          <label for="request-phone">WHATSAPP PHONE NUMBER</label><input id="request-phone" bind:value={requestPhone} placeholder="e.g. +91 98765 43210" inputmode="tel" autocomplete="tel" />
          <label for="request-item">WHAT WOULD YOU LIKE US TO MAKE?</label><input id="request-item" bind:value={requestItem} placeholder="e.g. Custom stickers, packaging, invitations" />
          <label for="request-details">PROJECT DETAILS (OPTIONAL)</label><textarea id="request-details" bind:value={requestDetails} rows="4" placeholder="Quantity, size, design ideas, deadline, etc."></textarea>
          {#if requestError}<p class="error-message" role="alert">{requestError}</p>{/if}
          <button class="button-dark lookup-button" type="submit" disabled={requestLoading}>{requestLoading ? 'Sending request…' : 'Send order request'} <span>↗</span></button>
        </form>{/if}
        <p class="privacy-note"><span>✳</span> Submitting this form is a request only. We will confirm your order before assigning an Order ID.</p>
      </div>
    </section><div class="tracker-bottom"><span>WE’LL BE IN TOUCH SOON.</span><button onclick={() => goTo('home')}>← Back to studio</button></div>
  </main>
{:else}
  <main class="tracker-page">
    <div class="tracker-top"><p class="eyebrow"><span class="eyebrow-dot"></span> CUSTOMER ORDER PORTAL</p><span>SEMBANG STUDIO / ORDER DESK</span></div>
    <section class="tracker-layout">
      <div class="tracker-intro"><p class="eyebrow">A LITTLE UPDATE FOR YOU</p><h1>Good things<br />are <em>in the making.</em></h1><p>Enter the details shared with your order confirmation to see where things stand. Your order journey, made simple.</p><div class="tracker-aside">NEED A HAND?<br /><a href="mailto:hello@sembangstudio.com">hello@sembangstudio.com ↗</a></div></div>
      <div class="tracker-card">
        <div class="card-top"><span>ORDER LOOKUP</span><span>01 — 01</span></div>
        <h2>Find your order</h2><p class="form-intro">Use the order ID and phone number associated with your order.</p>
        <form onsubmit={(e) => { e.preventDefault(); trackOrder(); }}>
          <label for="order-id">ORDER ID</label><input id="order-id" bind:value={orderId} placeholder="e.g. SS-1024" autocomplete="off" />
          <label for="phone">REGISTERED PHONE NUMBER</label><input id="phone" bind:value={phone} placeholder="Enter your phone number" inputmode="tel" autocomplete="tel" />
          {#if error}<p class="error-message" role="alert">{error}</p>{/if}
          <button class="button-dark lookup-button" type="submit" disabled={loading}>{loading ? 'Checking…' : 'Check order status'} <span>↗</span></button>
        </form>
        <p class="privacy-note"><span>✳</span> Your order details are only shown after both details match our records.</p>
        {#if order}
          <div class="order-result" aria-live="polite">
            <div class="result-heading"><div><span class="result-kicker">ORDER FOUND</span><h3>{order.orderId}</h3></div><span class="status-pill">{formatStatus(order.status)}</span></div>
            <div class="result-meta"><div><small>ITEM</small><b>{order.item || 'Custom order'}</b></div><div><small>EXPECTED DELIVERY</small><b>{order.expected || 'To be confirmed'}</b></div></div>
            <div class="progress-title"><b>Order progress</b><small>Updated {order.updatedAt || 'recently'}</small></div>
            <div class="progress-list">
              {#each steps as step, i}
                <div class:done={i <= stepIndex(order.status)} class:current={i === stepIndex(order.status)} class="progress-step"><span class="step-dot">{#if i < stepIndex(order.status)}✓{:else}{i + 1}{/if}</span><span>{step}</span></div>
              {/each}
            </div>
            {#if order.note}<p class="order-note">{order.note}</p>{/if}
          </div>
        {/if}
      </div>
    </section>
    <div class="tracker-bottom"><span>THOUGHTFULLY MADE, EVERY STEP OF THE WAY.</span><button onclick={() => goTo('home')}>← Back to studio</button></div>
  </main>
{/if}

<footer class="site-footer"><button class="wordmark footer-mark" onclick={() => goTo('home')}>SEMBANG<span>STUDIO</span><i>®</i></button><p>Thoughtful design. Meaningful experiences.</p><div class="footer-links"><a href="https://www.sembangstudio.com/" target="_blank" rel="noreferrer">Studio website ↗</a><a href="mailto:hello@sembangstudio.com">Email ↗</a><span>© 2026 SEMBANG STUDIO</span></div></footer>
