/* Game Changer: additive marketplace -> postcard bridge.
   Load AFTER featured-marketplace-data.js and BEFORE the Studio's inline script.
   No unverified images/prices are invented. */
(() => {
  'use strict';
  const listings = Array.isArray(window.GC_ADVANCED_LISTINGS) ? window.GC_ADVANCED_LISTINGS : [];
  const approved = listings.filter(x => x && typeof x.slug === 'string' && typeof x.name === 'string')
    .map(x => ({id:x.slug, name:x.name, stock:x.stock || '', category:x.category || '',
      price:typeof x.price === 'number' ? x.price : null,
      image:typeof x.image === 'string' ? x.image : '',
      url:'listing-' + x.slug + '.html'}));
  // The legacy Studio requires this key for selection and recipient-side hash loading.
  try {
    const prior = JSON.parse(localStorage.getItem('gc-approved-products') || '[]');
    const merged = Array.isArray(prior) ? prior.filter(x => !approved.some(y => y.id === x.id)).concat(approved) : approved;
    localStorage.setItem('gc-approved-products', JSON.stringify(merged));
  } catch (_) { /* private mode may disallow storage */ }
  const params = new URLSearchParams(location.search);
  const requested = params.get('listing_id') || params.get('item') || '';
  const match = approved.find(x => x.stock === requested || x.id === requested || x.name === requested) ||
    (/^\d+$/.test(requested) ? approved[Number(requested)-1] : null);
  document.addEventListener('DOMContentLoaded', () => {
    const type = document.getElementById('type');
    const select = document.getElementById('productId');
    const front = document.getElementById('front');
    if (!type || !select || !front) return;
    if (match && !location.hash.startsWith('#card=')) {
      type.value = 'marketplace';
      select.value = match.id;
      type.dispatchEvent(new Event('input', {bubbles:true}));
      select.dispatchEvent(new Event('input', {bubbles:true}));
    }
    const badge = document.createElement('div');
    badge.style.cssText = 'position:absolute;left:5%;right:5%;top:23%;z-index:2;padding:12px;border-radius:12px;background:rgba(4,16,34,.86);color:white;text-align:center;font:700 clamp(12px,2vw,20px) system-ui;pointer-events:none';
    front.appendChild(badge);
    function update() {
      const chosen = approved.find(x => x.id === select.value);
      badge.hidden = !chosen || type.value === 'personal';
      if (chosen) badge.textContent = chosen.name + (chosen.stock ? ' | Stock ' + chosen.stock : '') +
        (chosen.price !== null ? ' | $' + chosen.price.toLocaleString('en-US') : ' | Price to be confirmed');
      const productLink = document.getElementById('productlink');
      if (chosen && productLink) productLink.href = chosen.url;
    }
    select.addEventListener('change', update);
    type.addEventListener('change', update);
    document.getElementById('frontbtn')?.addEventListener('click', update);
    update();
  });
})();
