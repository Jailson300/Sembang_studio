<script>
  import {
  submitCustomerOrder,
  trackCustomerOrder
} from './lib/utils/api';

  import AdminLogin from './lib/components/AdminLogin.svelte';
  import {
  getAdminDashboard,
  approveCustomerOrder,
  updateCustomerOrderStatus,
  recordCustomerPayment,
  getCustomerPaymentHistory,
  getProductionOrders
} from './lib/utils/api';

  let page = $state('home');
  let isAdminLoggedIn = $state(false);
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
  let dashboardData = $state(null);
  let dashboardLoading = $state(false);
  let dashboardError = $state('');
  // Payment form states
  let paymentOrder = $state(null);
  let paymentTotal = $state('');
  let paymentAmount = $state('');
  let paymentMethod = $state('Cash');
  let paymentNotes = $state('');
  let paymentSaving = $state(false);
  // Payment history states
  let paymentHistory = $state([]);
  let paymentHistoryTotal = $state(0);
  let paymentHistoryLoading = $state(false);
  let paymentHistoryError = $state('');
  let showPaymentHistory = $state(false);
  // Payment history filters
let paymentSearch = $state('');
let paymentMethodFilter = $state('All');
let paymentDateFilter = $state('');
// Production board states
let productionOrders = $state([]);
let productionLoading = $state(false);
let productionError = $state('');
let showProductionBoard = $state(false);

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
    const data = await trackCustomerOrder(
      orderId.trim(),
      phone.trim()
    );

    if (!data.success || !data.order) {
      error = data.message || 'Order not found. Please check your details.';
      return;
    }

    // Convert backend response into the format
    // already used by your Svelte design.
    order = {
      orderId: data.order.orderId,
      customer: data.order.customerName,
      item: `${data.order.product} · ${data.order.quantity} pcs`,
      status: data.order.orderStatus,
      updatedAt: data.order.orderDate,
      expected: data.order.expectedDelivery,
      note: 'Your order information has been retrieved successfully.'
    };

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
    requestError = 'Please enter your name, phone number and product.';
    return;
  }

  if (!/^\+?[0-9\s()-]{10,16}$/.test(requestPhone.trim())) {
    requestError = 'Please enter a valid phone number.';
    return;
  }

  requestLoading = true;

  try {
    const result = await submitCustomerOrder({
      name: requestName.trim(),
      phone: requestPhone.trim(),
      product: requestItem.trim(),
      quantity: 1,
      details: requestDetails.trim()
    });

    if (!result.success) {
      throw new Error(result.message || 'Order submission failed.');
    }

    requestSent = true;
    requestName = '';
    requestPhone = '';
    requestItem = '';
    requestDetails = '';

  } catch (e) {
    requestError = e.message || 'Something went wrong. Please try again.';
  } finally {
    requestLoading = false;
  }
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

  async function loadAdminDashboard() {
  dashboardLoading = true;
  dashboardError = '';

  try {
    const token = sessionStorage.getItem('adminToken');

    if (!token) {
      throw new Error('Session expired. Please log in again.');
    }

    const result = await getAdminDashboard(token);

    if (!result.success) {
      throw new Error(result.message || 'Unable to load dashboard.');
    }

    dashboardData = result;
  } catch (error) {
    dashboardError = error.message || 'Something went wrong.';
  } finally {
    dashboardLoading = false;
  }
}

async function loadPaymentHistory() {
  paymentHistoryLoading = true;
  paymentHistoryError = '';

  try {
    const token = sessionStorage.getItem('adminToken');

    if (!token) {
      throw new Error('Please log in again.');
    }

    const result = await getCustomerPaymentHistory(token);

    if (!result.success) {
      throw new Error(result.message || 'Unable to load payment history.');
    }

    paymentHistory = result.transactions;
    paymentHistoryTotal = result.totalCollected;

  } catch (error) {
    paymentHistoryError =
      error.message || 'Something went wrong.';

  } finally {
    paymentHistoryLoading = false;
  }
}

let filteredPayments = $derived(
  paymentHistory.filter((transaction) => {
    const search = paymentSearch.toLowerCase().trim();

    const matchesSearch =
      transaction.orderId.toLowerCase().includes(search) ||
      transaction.customerName.toLowerCase().includes(search);

    const matchesMethod =
      paymentMethodFilter === 'All' ||
      transaction.paymentMethod === paymentMethodFilter;

    const matchesDate =
      !paymentDateFilter ||
      transaction.dateKey === paymentDateFilter;

    return matchesSearch && matchesMethod && matchesDate;
  })
);

async function loadProductionOrders() {
  productionLoading = true;
  productionError = '';

  try {
    const token = sessionStorage.getItem('adminToken');

    if (!token) {
      throw new Error('Please log in again.');
    }

    const result = await getProductionOrders(token);

    if (!result.success) {
      throw new Error(
        result.message || 'Unable to load production orders.'
      );
    }

    productionOrders = result.orders;

  } catch (error) {
    productionError =
      error.message || 'Something went wrong.';

  } finally {
    productionLoading = false;
  }
}

const productionStages = $derived(
  [
    'Order Confirmed',
    'Designing',
    'Printing',
    'Finishing',
    'Ready for Delivery',
    'Delivered'
  ].map((stage) => ({
    name: stage,
    orders: productionOrders.filter(
      (order) => order.orderStatus === stage
    )
  }))
);

async function handleApproveOrder(rowNumber) {
  const confirmed = window.confirm(
    'Are you sure you want to approve this order?'
  );

  if (!confirmed) return;

  try {
    const token = sessionStorage.getItem('adminToken');

    if (!token) {
      throw new Error('Please log in again.');
    }

    const result = await approveCustomerOrder(token, rowNumber);

    if (!result.success) {
      throw new Error(result.message);
    }

    alert(
      'Order approved successfully! Order ID: ' + result.orderId
    );

    await loadAdminDashboard();

  } catch (error) {
    alert(error.message || 'Unable to approve order.');
  }
}

async function handleUpdateStatus(rowNumber, status) {
  try {
    const token = sessionStorage.getItem('adminToken');

    if (!token) {
      throw new Error('Please log in again.');
    }

    const result = await updateCustomerOrderStatus(
      token,
      rowNumber,
      status
    );

    if (!result.success) {
      throw new Error(result.message);
    }

    // Immediately move the order to its new production stage
    productionOrders = productionOrders.map((order) =>
      order.rowNumber === rowNumber
        ? { ...order, orderStatus: status }
        : order
    );

    alert('Order status updated successfully!');

    await loadAdminDashboard();

  } catch (error) {
    alert(error.message || 'Unable to update order status.');
  }
}

function openPaymentForm(order) {
  paymentOrder = order;
  paymentTotal = String(order.totalAmount || '');
  paymentAmount = '0';
  paymentMethod = 'Cash';
  paymentNotes = '';
}

async function handleSavePayment() {
  if (!paymentOrder) return;

  paymentSaving = true;

  try {
    const token = sessionStorage.getItem('adminToken');

    if (!token) {
      throw new Error('Please log in again.');
    }

    const result = await recordCustomerPayment(
      token,
      paymentOrder.rowNumber,
      Number(paymentTotal),
      Number(paymentAmount),
      paymentMethod,
      paymentNotes
    );

    if (!result.success) {
      throw new Error(result.message);
    }

    alert(
      'Payment saved successfully!\n' +
      'Payment Status: ' + result.paymentStatus +
      '\nOutstanding: ₹' + result.outstandingAmount
    );

    paymentOrder = null;
    await loadAdminDashboard();

  } catch (error) {
    alert(error.message || 'Unable to save payment.');
  } finally {
    paymentSaving = false;
  }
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
  {:else if page === 'admin'}
  {#if isAdminLoggedIn}
  <div class="admin-dashboard">

    <div class="admin-header">
      <div>
        <h1>Admin Dashboard</h1>
        <button
  onclick={() => {
    showPaymentHistory = !showPaymentHistory;

    if (showPaymentHistory) {
      loadPaymentHistory();
    }
  }}
>
  {showPaymentHistory ? 'Hide Payment History' : 'View Payment History'}
</button>
<button
  onclick={() => {
    showProductionBoard = !showProductionBoard;

    if (showProductionBoard) {
      loadProductionOrders();
    }
  }}
>
  {showProductionBoard ? 'Hide Production Board' : 'Production Board'}
</button>
        <p>Welcome back to Sembang Studio.</p>
      </div>
  
      <button onclick={() => {
        sessionStorage.removeItem('adminToken');
        isAdminLoggedIn = false;
        dashboardData = null;
      }}>
        Logout
      </button>
    </div>
  
    {#if dashboardLoading}
      <p>Loading dashboard...</p>
  
    {:else if dashboardError}
      <p class="error-message">{dashboardError}</p>
      <button onclick={loadAdminDashboard}>Try Again</button>
  
    {:else if dashboardData}
  
      <h2>Order Overview</h2>
  
      <div class="dashboard-grid">
        <div class="dashboard-card">
          <h3>Total Orders</h3>
          <p>{dashboardData.summary.totalOrders}</p>
        </div>
  
        <div class="dashboard-card">
          <h3>Pending Approvals</h3>
          <p>{dashboardData.summary.pendingApprovals}</p>
        </div>
  
        <div class="dashboard-card">
          <h3>Confirmed Orders</h3>
          <p>{dashboardData.summary.confirmedOrders}</p>
        </div>
  
        <div class="dashboard-card">
          <h3>In Production</h3>
          <p>{dashboardData.summary.inProduction}</p>
        </div>
  
        <div class="dashboard-card">
          <h3>Completed Orders</h3>
          <p>{dashboardData.summary.completedOrders}</p>
        </div>
      </div>
  
      <h2>Financial Overview</h2>
  
      <div class="dashboard-grid">
        <div class="dashboard-card">
          <h3>Total Revenue</h3>
          <p>₹{dashboardData.summary.totalRevenue}</p>
        </div>
  
        <div class="dashboard-card">
          <h3>Amount Received</h3>
          <p>₹{dashboardData.summary.amountReceived}</p>
        </div>
  
        <div class="dashboard-card">
          <h3>Outstanding Amount</h3>
          <p>₹{dashboardData.summary.outstandingAmount}</p>
        </div>
      </div>
  
      <h2>Recent Orders</h2>
  
      <div class="orders-table">
        <table>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Product</th>
              <th>Quantity</th>
              <th>Status</th>
              <th>Payment Action</th>
              <th>Payment</th>
              <th>Action</th>
            </tr>
          </thead>
  
          <tbody>
            {#each dashboardData.recentOrders as order}
              <tr>
                <td>{order.orderId}</td>
                <td>{order.customerName}</td>
                <td>{order.product}</td>
                <td>{order.quantity}</td>
                <td>
                  {#if order.approvalStatus === 'Approved'}
                    <select
                      value={order.orderStatus}
                      onchange={(event) =>
                        handleUpdateStatus(
                          order.rowNumber,
                          event.currentTarget.value
                        )
                      }
                    >
                      <option value="Order Confirmed">Order Confirmed</option>
                      <option value="Designing">Designing</option>
                      <option value="Printing">Printing</option>
                      <option value="Finishing">Finishing</option>
                      <option value="Ready for Delivery">Ready for Delivery</option>
                      <option value="Delivered">Delivered</option>
                    </select>
                  {:else}
                    <span>Awaiting Approval</span>
                  {/if}
                </td>
                <td>
                  {#if order.approvalStatus === 'Approved'}
                    <button onclick={() => openPaymentForm(order)}>
                      Manage Payment
                    </button>
                  {:else}
                    <span>Approve first</span>
                  {/if}
                </td>
                <td>{order.paymentStatus}</td>
                <td>
                  {#if order.approvalStatus === 'Pending'}
                    <button onclick={() => handleApproveOrder(order.rowNumber)}>
                      Approve
                    </button>
                  {:else}
                    <span>Approved</span>
                  {/if}
                </td>
              </tr>
            {:else}
              <tr>
                <td colspan="8">No orders found.</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      {#if showPaymentHistory}
  <div class="payment-history-section">
    <div class="payment-history-header">
      <h2>Payment History</h2>
      <h3>
        Total Collected: ₹{paymentHistoryTotal.toLocaleString('en-IN')}
      </h3>
    </div>

    <div class="payment-filters">

      <input
        type="text"
        placeholder="Search Order ID or Customer..."
        bind:value={paymentSearch}
      />
    
      <select bind:value={paymentMethodFilter}>
        <option value="All">All Payment Methods</option>
        <option value="Cash">Cash</option>
        <option value="UPI">UPI</option>
        <option value="Bank Transfer">Bank Transfer</option>
        <option value="Other">Other</option>
      </select>
    
      <input
        type="date"
        bind:value={paymentDateFilter}
      />
    
      <button
        onclick={() => {
          paymentSearch = '';
          paymentMethodFilter = 'All';
          paymentDateFilter = '';
        }}
      >
        Clear Filters
      </button>
    
    </div>

    {#if paymentHistoryLoading}
      <p>Loading payment history...</p>

    {:else if paymentHistoryError}
      <p class="error-message">{paymentHistoryError}</p>

    {:else if paymentHistory.length === 0}
      <p>No payment transactions found.</p>

    {:else}
      <div class="orders-table-wrapper">
        <table class="orders-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Amount Received</th>
              <th>Payment Method</th>
              <th>Notes</th>
            </tr>
          </thead>

          <tbody>
            {#if filteredPayments.length === 0}
            <tr>
              <td colspan="6" style="text-align: center;">
                No matching transactions found.
              </td>
            </tr>
          {:else}
            {#each filteredPayments as transaction}
              <tr>
                <td>{transaction.date}</td>
                <td>{transaction.orderId}</td>
                <td>{transaction.customerName}</td>
                <td>
                  ₹{transaction.paymentReceived.toLocaleString('en-IN')}
                </td>
                <td>{transaction.paymentMethod}</td>
                <td>{transaction.notes || '-'}</td>
              </tr>
            {/each}
            {/if}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
{/if}
  
    {/if}

    {#if showProductionBoard}
  <div class="production-board-section">

    <div class="production-board-header">
      <h2>Production Board</h2>
      <p>Track every approved order through production.</p>
    </div>

    {#if productionLoading}
      <p>Loading production orders...</p>

    {:else if productionError}
      <p class="error-message">{productionError}</p>

    {:else}
      <div class="production-board">

        {#each productionStages as stage}
          <div class="production-column">

            <div class="production-column-header">
              <h3>{stage.name}</h3>
              <span>{stage.orders.length}</span>
            </div>

            {#if stage.orders.length === 0}
              <p class="empty-production">
                No orders in this stage.
              </p>
            {:else}

              {#each stage.orders as order}
                <div class="production-order-card">

                  <strong>{order.orderId}</strong>

                  <p>{order.customerName}</p>

                  <p>
                    <strong>Product:</strong> {order.product}
                  </p>

                  <p>
                    <strong>Quantity:</strong> {order.quantity}
                  </p>

                  <p>
                    <strong>Order Date:</strong> {order.orderDate}
                  </p>

                  <p>
                    <strong>Expected Delivery:</strong>
                    {order.expectedDelivery || 'Not set'}
                  </p>

                  <label>Update Production Stage</label>

                  <select
                    value={order.orderStatus}
                    onchange={(event) =>
                      handleUpdateStatus(
                      order.rowNumber,
                      event.currentTarget.value
                     )
                  }
                  >
                    <option value="Order Confirmed">Order Confirmed</option>
                    <option value="Designing">Designing</option>
                    <option value="Printing">Printing</option>
                    <option value="Finishing">Finishing</option>
                    <option value="Ready for Delivery">Ready for Delivery</option>
                    <option value="Delivered">Delivered</option>
                  </select>

                </div>
              {/each}

            {/if}
          </div>
        {/each}

      </div>
    {/if}

  </div>
{/if}
  
    {#if paymentOrder}
    <div class="payment-overlay">
      <div class="payment-modal">
  
        <h2>Manage Payment</h2>
  
        <p>
          Order: <strong>{paymentOrder.orderId}</strong>
        </p>
  
        <p>
          Customer: {paymentOrder.customerName}
        </p>
  
        <label>Total Order Amount (₹)</label>
        <input
          type="number"
          min="0.01"
          step="0.01"
          bind:value={paymentTotal}
        />
  
        <label>Payment Received Now (₹)</label>
        <input
          type="number"
          min="0"
          step="0.01"
          bind:value={paymentAmount}
        />

        <div class="payment-balance">
          <p>
            Previously Paid: ₹{Number(paymentOrder.amountPaid) || 0}
          </p>
        
          <p>
            Remaining After This Payment:
            <strong>
              ₹{
                Number(paymentTotal || 0) -
                (Number(paymentOrder.amountPaid) || 0) -
                Number(paymentAmount || 0)
              }
            </strong>
          </p>
        </div>
  
        <label>Payment Method</label>
        <select bind:value={paymentMethod}>
          <option value="Cash">Cash</option>
          <option value="UPI">UPI</option>
          <option value="Bank Transfer">Bank Transfer</option>
          <option value="Other">Other</option>
        </select>
  
        <label>Notes</label>
        <textarea
          bind:value={paymentNotes}
          placeholder="Optional payment notes..."
        ></textarea>
  
        <div class="payment-actions">
          <button
            onclick={handleSavePayment}
            disabled={paymentSaving}
          >
            {paymentSaving ? 'Saving...' : 'Save Payment'}
          </button>
  
          <button
            onclick={() => paymentOrder = null}
            disabled={paymentSaving}
          >
            Cancel
          </button>
        </div>
  
      </div>
    </div>
  {/if}
  </div>
  {:else}
  <AdminLogin onLogin={() => {
    isAdminLoggedIn = true;
    loadAdminDashboard();
  }} />
  {/if}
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

<footer class="site-footer"><button class="wordmark footer-mark" onclick={() => goTo('home')}>SEMBANG<span>STUDIO</span><i>®</i></button><p>Thoughtful design. Meaningful experiences.</p><div class="footer-links"><a href="https://www.sembangstudio.com/" target="_blank" rel="noreferrer">Studio website ↗</a><a href="mailto:hello@sembangstudio.com">Email ↗</a><span>© 2026 SEMBANG STUDIO</span></div><button onclick={() => goTo('admin')}>
  Admin Login
</button></footer>
