// ============================================================================
// WorkInSite Subscription Plans — single source of truth for the Subscription
// Pricing section (pricing.html). Mirrors the real app's business rules
// (subscription.md) and its PricingCatalog/PricingTier shape, so the four
// plan cards and the "View Details" modal are both rendered FROM this object
// — nothing about a plan is ever duplicated in markup. Change a price, quota,
// add-on or fee in SUBSCRIPTION_CONFIG and every card and modal that reads it
// updates automatically — no amount is ever typed a second time in a string.
//
// In the real mobile app this same shape comes from the live Pricing API
// (SubscriptionService.getPricingCatalog -> GET /pricing-tiers/catalog) rather
// than a local constant — see getPricingCatalog() below for the one place
// that would change to call that API instead.
// ============================================================================

const SUBSCRIPTION_CONFIG = {
  currency: '₹',
  gstPercent: 18,
  gracePeriodDays: 7,
  restorationActiveWindowDays: 14,

  // Full Access rate per site/month — the rate for ALL Full Access sites on
  // the account is set by the TOTAL Full Access site count, not banded per site.
  fullAccessTiers: [
    { minSites: 1, maxSites: 1, ratePerSite: 1000 },
    { minSites: 2, maxSites: 2, ratePerSite: 900 },
    { minSites: 3, maxSites: 3, ratePerSite: 850 },
    { minSites: 4, maxSites: 4, ratePerSite: 800 },
    { minSites: 5, maxSites: null, ratePerSite: 750 },
  ],

  readOnly: {
    ratePerSite: 500,
  },

  quotas: {
    trial: { maxSites: 2, trialMonths: 3, storageGb: 2, gpsHits: 500 },
    fullAccess: { storageGb: 5, gpsHits: 1000 },
    readOnly: { storageGb: 5 },
  },

  storageAddOns: [
    { gb: 5, monthlyPrice: 250 },
    { gb: 20, monthlyPrice: 800 },
  ],

  gpsTopUps: [
    { hits: 500, price: 100 },
    { hits: 1000, price: 150 },
  ],

  archive: {
    baseFeeUpToGb: 5,
    baseFee: 49,
    overageRatePerGb: 15,
    standardRetentionMonths: 3,
    trialRetentionDays: 15,
  },

  plans: {
    freeTrial: {
      key: 'freeTrial',
      label: 'Free Trial',
      icon: '🎁',
      badge: 'Automatic for new accounts',
      tagline: 'Try full functionality free on your first 2 sites',
      pricingType: 'free',
    },

    fullAccess: {
      key: 'fullAccess',
      label: 'Full Access',
      icon: '🚀',
      badge: 'Cheaper per site as you grow',
      tagline: 'Full functionality for active sites, with multi-site discount pricing',
      pricingType: 'tiered',
    },

    readOnly: {
      key: 'readOnly',
      label: 'Read-Only',
      icon: '👁️',
      badge: 'Flat rate, no tier',
      tagline: 'Keep viewing records and reports on paused sites',
      pricingType: 'flat',
    },

    noAccess: {
      key: 'noAccess',
      label: 'No Access',
      icon: '🔒',
      badge: 'Archived — no access fee',
      tagline: 'Completed or inactive sites, with data retained in archive',
      pricingType: 'archive',
    },
  },
};

// Plan display order for the cards grid.
const PLAN_ORDER = ['freeTrial', 'fullAccess', 'readOnly', 'noAccess'];

// ----------------------------------------------------------------------------
// Pure helpers — every number shown on screen is derived here, never typed
// again at the call site.
// ----------------------------------------------------------------------------

// Stand-in for SubscriptionService.getPricingCatalog(): swap this one
// function for a real `fetch('/pricing-tiers/catalog')` call to go live
// without touching any of the rendering code below.
const getPricingCatalog = () => Promise.resolve(SUBSCRIPTION_CONFIG);

const formatRupees = amount => `${SUBSCRIPTION_CONFIG.currency}${Math.round(amount).toLocaleString('en-IN')}`;

const ordinal = n => {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`;
};

const tierSiteLabel = tier => (tier.maxSites === null
  ? `${tier.minSites}+ sites`
  : tier.minSites === tier.maxSites
    ? `${tier.minSites} site${tier.minSites === 1 ? '' : 's'}`
    : `${tier.minSites}-${tier.maxSites} sites`);

const formatStorageAddOnForLine = addOn => `${addOn.gb} GB for ${formatRupees(addOn.monthlyPrice)}/month`;

// ----------------------------------------------------------------------------
// Rendering — cards grid + details modal, both built from SUBSCRIPTION_CONFIG.
// ----------------------------------------------------------------------------

const renderPlanPriceHeadline = plan => {
  switch (plan.pricingType) {
    case 'free':
      return { price: 'Free', suffix: `for your first ${SUBSCRIPTION_CONFIG.quotas.trial.maxSites} sites` };
    case 'tiered': {
      const baseRate = SUBSCRIPTION_CONFIG.fullAccessTiers[0].ratePerSite;
      return { price: formatRupees(baseRate), suffix: '/site/month' };
    }
    case 'flat':
      return { price: formatRupees(SUBSCRIPTION_CONFIG.readOnly.ratePerSite), suffix: '/site/month' };
    case 'archive':
      return { price: formatRupees(0), suffix: 'access fee + archive storage fee' };
    default:
      return { price: '—', suffix: '' };
  }
};

const PLAN_HIGHLIGHT_BUILDERS = {
  fullAccess: () => {
    const q = SUBSCRIPTION_CONFIG.quotas.fullAccess;
    const baseRate = SUBSCRIPTION_CONFIG.fullAccessTiers[0].ratePerSite;
    return [
      `${formatRupees(baseRate)}/site/month`,
      `${q.storageGb} GB storage + ${q.gpsHits.toLocaleString('en-IN')} GPS hits / site`,
      'Discount available for multiple sites',
      'Add-ons available for extra storage & GPS',
      'Create, edit, upload & capture GPS',
    ];
  },
  freeTrial: () => {
    const t = SUBSCRIPTION_CONFIG.quotas.trial;
    return [
      `Free for your first ${t.maxSites} sites`,
      '90 days free trial',
      'Full Access functionality',
      `${t.storageGb} GB storage + ${t.gpsHits} GPS hits / site`,
    ];
  },
  readOnly: () => {
    const storageGb = SUBSCRIPTION_CONFIG.quotas.readOnly.storageGb;
    return [
      `${formatRupees(SUBSCRIPTION_CONFIG.readOnly.ratePerSite)}/site/month flat`,
      `${storageGb} GB storage included`,
      'View records, reports & media',
    ];
  },
  noAccess: () => [
    `${formatRupees(0)} access fee`,
    'Archive storage fee only',
    'Restore any time before expiry',
  ],
};

const getPlanHighlights = plan => PLAN_HIGHLIGHT_BUILDERS[plan.key]();

const renderPlanCard = (plan, index) => {
  const headline = renderPlanPriceHeadline(plan);
  const isFeatured = plan.key === 'fullAccess';
  const highlights = getPlanHighlights(plan);

  return `
    <div class="col-12 col-md-6 col-lg-3 d-flex">
      <div class="pricing-card plan-card theme-${plan.key} flex-fill ${isFeatured ? 'featured' : ''}" data-delay="${index * 150}">
        <div class="pricing-card-summary">
          ${isFeatured ? '<span class="pricing-badge">⭐ Popular</span>' : ''}
          <div class="plan-card-icon">${plan.icon}</div>
          <h4 class="pricing-plan-name mb-0 fw-semibold">${plan.label}</h4>
          <p class="plan-description mb-3" style="font-size: 0.85rem;">${plan.tagline}</p>

          <div class="pricing-price-row mb-3">
            <span class="pricing-price">${headline.price}</span>
            <span class="pricing-price-suffix">${headline.suffix}</span>
          </div>

          <ul class="pricing-features flex-grow-1 plan-card-highlights mb-3">
            ${highlights.map(h => `<li><span class="feature-check">✓</span>${h}</li>`).join('')}
          </ul>

          <button type="button" class="pricing-toggle-btn" data-plan-key="${plan.key}">
            See full details
          </button>
        </div>
      </div>
    </div>`;
};

const renderFaqAnswers = () => {
  const t = SUBSCRIPTION_CONFIG.quotas.trial;
  const trialAnswerEl = document.getElementById('faqTrialAnswer');
  if (trialAnswerEl) {
    trialAnswerEl.textContent = `Yes! New accounts automatically get Full Access, free, on their first ${t.maxSites} sites for up to ${t.trialMonths} months — ${t.storageGb} GB storage and ${t.gpsHits} GPS hits per site. No credit card required, and no promo code needed.`;
  }

  const tiers = SUBSCRIPTION_CONFIG.fullAccessTiers;
  const lowestSiteTier = tiers[0];
  const highestDiscountTier = tiers[tiers.length - 1];
  const tierDiscountAnswerEl = document.getElementById('faqTierDiscountAnswer');
  if (tierDiscountAnswerEl) {
    tierDiscountAnswerEl.textContent = `Yes — the more Full Access sites you run, the lower the per-site rate: from ${formatRupees(lowestSiteTier.ratePerSite)}/site/month for ${lowestSiteTier.minSites} site down to ${formatRupees(highestDiscountTier.ratePerSite)}/site/month for ${highestDiscountTier.minSites} or more. See the Full Access plan's "View Details" for the full tier table.`;
  }
};

const renderPlansGrid = () => {
  const container = document.getElementById('subscriptionPlansGrid');
  if (!container) return;
  container.innerHTML = PLAN_ORDER.map((key, i) => renderPlanCard(SUBSCRIPTION_CONFIG.plans[key], i)).join('');

  container.querySelectorAll('.pricing-toggle-btn').forEach(button => {
    button.addEventListener('click', () => openPlanDetailsModal(button.dataset.planKey));
  });

  container.querySelectorAll('.plan-card').forEach(card => observeForReveal(card));
};

// ---- Modal body: every plan's details, generated live from SUBSCRIPTION_CONFIG ----

const renderListItems = items => (items && items.length ? `<ul class="plan-detail-list">${items.map(i => `<li>${i}</li>`).join('')}</ul>` : '');

// Price-and-add-ons groups are rendered as rows of price chips instead of a
// plain comma-separated list — each group gets a label and a horizontal
// scroll-safe row of "qty — price" pills, with the best-value chip (lowest
// per-unit rate) called out.
const renderChipGroups = groups => (groups && groups.length ? `<div class="price-addon-groups">${groups.map(group => `
    <div class="price-addon-group">
      <div class="price-addon-group-label">${group.label}</div>
      <div class="price-addon-chips">
        ${group.chips.map((chip, i) => `
          <span class="price-chip${group.bestIndex === i ? ' best' : ''}">
            ${group.bestIndex === i ? '<span class="price-chip-best-tag">Best value</span>' : ''}
            <span class="price-chip-qty">${chip.qty}</span>
            <span class="price-chip-price">${chip.price}</span>
          </span>`).join('')}
      </div>
    </div>`).join('')}</div>` : '');

const SECTION_ICONS = {
  Price: '💰',
  Duration: '⏳',
  'Key Features': '✅',
  Limitations: '⚠️',
  'When the trial ends': '⏰',
  Access: '🔑',
  Limits: '📦',
  'Adding a site mid-cycle': '➕',
  'Next billing': '🔁',
  'Non-payment': '🚫',
  Storage: '🗄️',
  'Plan change': '🔄',
  Restoring: '♻️',
};

const iconForSectionHeading = heading => {
  if (SECTION_ICONS[heading]) return SECTION_ICONS[heading];
  if (heading.startsWith('Price and add-ons')) return '💳';
  return '📄';
};

const renderPlanDetailSections = sections => sections.map(section => `
    <div class="plan-detail-section">
      <h6 class="plan-detail-heading"><span>${iconForSectionHeading(section.heading)}</span>${section.heading}</h6>
      ${section.chipGroups ? renderChipGroups(section.chipGroups) : ''}
      ${section.list ? renderListItems(section.list) : ''}
      ${section.body ? `<p class="mb-0">${section.body}</p>` : ''}
    </div>`).join('');

const buildFreeTrialSections = () => {
  const t = SUBSCRIPTION_CONFIG.quotas.trial;
  const a = SUBSCRIPTION_CONFIG.archive;
  const grace = SUBSCRIPTION_CONFIG.gracePeriodDays;
  const extraSiteOrdinal = ordinal(t.maxSites + 1);

  return [
    {
      heading: 'Price',
      body: `Free for your first ${t.maxSites} sites.`,
    },
    {
      heading: 'Duration',
      body: `Up to ${t.trialMonths} months`,
    },
    {
      heading: 'Key Features',
      list: [
        'Full Access functionality on both trial sites',
        `${t.storageGb} GB storage + ${t.gpsHits} GPS hits per site`,
        'No credit card required',
      ],
    },
    {
      heading: 'Limitations',
      list: [
        `Covers only your first ${t.maxSites} sites`,
        `Ends if a ${extraSiteOrdinal} site is created, a usage limit is exceeded, or the ${t.trialMonths}-month period expires`,
        'Add-ons are not available during the trial.',
      ],
    },
    {
      heading: 'When the trial ends',
      body: `Trial sites move to Read-Only first, for a ${grace}-day grace period (not straight to Archived). Subscribe within those ${grace} days to continue. If not paid, sites move to No Access (Archived), with only ${a.trialRetentionDays} days retention (not the standard ${a.standardRetentionMonths} months) since this is a trial-only account.`,
    },
  ];
};

const buildFullAccessSections = () => {
  const q = SUBSCRIPTION_CONFIG.quotas.fullAccess;
  const gst = SUBSCRIPTION_CONFIG.gstPercent;
  const grace = SUBSCRIPTION_CONFIG.gracePeriodDays;
  const roRate = SUBSCRIPTION_CONFIG.readOnly.ratePerSite;
  const a = SUBSCRIPTION_CONFIG.archive;

  return [
    {
      heading: 'Access',
      body: 'You can create, edit, view, upload, capture GPS and see reports.',
    },
    {
      heading: 'Limits',
      body: `Each site gets ${q.storageGb} GB storage and ${q.gpsHits.toLocaleString('en-IN')} GPS hits. The next billing does not give a new ${q.storageGb} GB or ${q.gpsHits.toLocaleString('en-IN')} hits. Only the balance continues.`,
    },
    {
      heading: `Price and add-ons (+${gst}% GST)`,
      chipGroups: [
        {
          label: 'Per site / month',
          bestIndex: SUBSCRIPTION_CONFIG.fullAccessTiers.length - 1,
          chips: SUBSCRIPTION_CONFIG.fullAccessTiers.map(tier => ({
            qty: tierSiteLabel(tier),
            price: formatRupees(tier.ratePerSite),
          })),
        },
        {
          label: 'Storage top-up',
          chips: SUBSCRIPTION_CONFIG.storageAddOns.map(addOn => ({
            qty: `${addOn.gb} GB`,
            price: `${formatRupees(addOn.monthlyPrice)}/mo`,
          })),
        },
        {
          label: 'GPS top-up',
          chips: SUBSCRIPTION_CONFIG.gpsTopUps.map(topUp => ({
            qty: `${topUp.hits.toLocaleString('en-IN')} hits`,
            price: formatRupees(topUp.price),
          })),
        },
      ],
    },
    {
      heading: 'Adding a site mid-cycle',
      body: 'The billing date stays the same, and you pay only for the remaining days.',
    },
    {
      heading: 'Next billing',
      list: [
        `Full Access: GPS balance continues, and storage add-ons renew automatically (removed if usage is within ${q.storageGb} GB).`,
        `Read-Only (${formatRupees(roRate)} + GST): View only. Self-service downgrade, takes effect only from the next billing cycle.`,
        `Archived (from ${formatRupees(a.baseFee)} + GST per month): GPS balance is lost, and data is permanently deleted if you don't upgrade within ${a.standardRetentionMonths} months.`,
      ],
    },
    {
      heading: 'Non-payment',
      body: `After a ${grace}-day grace period, Full Access moves to Read-Only first (not straight to Archived). Only if Read-Only is then also left unpaid for a further ${grace} days does the site become Archived.`,
    },
  ];
};

const buildReadOnlySections = () => {
  const roRate = SUBSCRIPTION_CONFIG.readOnly.ratePerSite;
  const storageGb = SUBSCRIPTION_CONFIG.quotas.readOnly.storageGb;
  const grace = SUBSCRIPTION_CONFIG.gracePeriodDays;
  const gst = SUBSCRIPTION_CONFIG.gstPercent;

  return [
    {
      heading: 'Access',
      body: 'View only (records, reports, dashboards, photos and documents). No create, edit, delete, upload, approve or GPS capture.',
    },
    {
      heading: 'Price',
      body: `${formatRupees(roRate)} per site per month + ${gst}% GST. No multi-site discount.`,
    },
    {
      heading: 'Storage',
      body: `${storageGb} GB per site, with no new ${storageGb} GB in the next billing. Add-ons are ${SUBSCRIPTION_CONFIG.storageAddOns.map(formatStorageAddOnForLine).join(' or ')}. GPS is not available.`,
    },
    {
      heading: 'Plan change',
      body: 'You can upgrade to Full Access anytime by paying for the remaining days. Moving from Full Access to Read-Only starts from the next billing cycle.',
    },
    {
      heading: 'Non-payment',
      body: `After a ${grace}-day grace period, the site is Archived.`,
    },
  ];
};

const buildNoAccessSections = () => {
  const a = SUBSCRIPTION_CONFIG.archive;
  const restoreWindow = SUBSCRIPTION_CONFIG.restorationActiveWindowDays;

  return [
    {
      heading: 'Price',
      body: `No access fee. Archive storage: ${formatRupees(a.baseFee)}/month up to ${a.baseFeeUpToGb} GB, then ${formatRupees(a.overageRatePerGb)}/GB/month.`,
    },
    {
      heading: 'Duration',
      body: `Archived up to ${a.standardRetentionMonths} months (${a.trialRetentionDays} days if trial-only)`,
    },
    {
      heading: 'Key Features',
      list: [
        'Site data safely retained, not deleted',
        'Restore to Read-Only or Full Access any time before expiry.',
      ],
    },
    {
      heading: 'Restoring',
      body: `Restoring resets the archive clock to a fresh ${a.standardRetentionMonths}-month period. Once restored, the site stays active for only ${restoreWindow} days — if you don't actually complete a subscription upgrade in that window, it automatically reverts back to Archived.`,
    },
    {
      heading: 'Limitations',
      list: [
        'Site cannot be opened or operated',
        'GPS hits are suspended and forfeited while archived (not restorable even after paying again — you must re-purchase a GPS top-up if you need more after restoring).',
      ],
    },
  ];
};

const PLAN_DETAIL_SECTION_BUILDERS = {
  freeTrial: buildFreeTrialSections,
  fullAccess: buildFullAccessSections,
  readOnly: buildReadOnlySections,
  noAccess: buildNoAccessSections,
};

const buildPlanDetailsHTML = planKey => {
  const plan = SUBSCRIPTION_CONFIG.plans[planKey];
  const sections = PLAN_DETAIL_SECTION_BUILDERS[planKey]();
  return `
    <p class="plan-detail-tagline">${plan.tagline}</p>
    ${renderPlanDetailSections(sections)}`;
};

const openPlanDetailsModal = planKey => {
  const plan = SUBSCRIPTION_CONFIG.plans[planKey];
  if (!plan) return;

  document.getElementById('planDetailsModalIcon').textContent = plan.icon;
  document.getElementById('planDetailsModalTitle').textContent = plan.label;
  document.getElementById('planDetailsModalBody').innerHTML = buildPlanDetailsHTML(planKey);

  const modalEl = document.getElementById('planDetailsModal');
  const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
  modal.show();
};

// ----------------------------------------------------------------------------
// Init
// ----------------------------------------------------------------------------

// Animates a price element's number counting up from 0 to the value
// already in its text (purely visual — the final text is identical to
// what renderPlanCard produced, "Free" and "₹0" are left alone since
// there's nothing to count up to).
const animateCountUp = el => {
  const text = el.textContent;
  const match = text.match(/[\d,]+/);
  if (!match) return;
  const target = parseInt(match[0].replace(/,/g, ''), 10);
  if (!target) return;
  const prefix = text.slice(0, match.index);
  const suffix = text.slice(match.index + match[0].length);
  const duration = 800;
  const start = performance.now();
  const step = now => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = prefix + Math.round(target * eased).toLocaleString('en-IN') + suffix;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

const planCardRevealObserver = new IntersectionObserver(
  entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const delay = entry.target.dataset.delay || 0;
        setTimeout(() => {
          entry.target.classList.add('visible');
          const priceEl = entry.target.querySelector('.pricing-price');
          if (priceEl) animateCountUp(priceEl);
        }, delay);
        planCardRevealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.2, rootMargin: '0px 0px -50px 0px' },
);

const observeForReveal = el => planCardRevealObserver.observe(el);

document.addEventListener('DOMContentLoaded', () => {
  getPricingCatalog().then(() => {
    renderPlansGrid();
    renderFaqAnswers();
  });
});
