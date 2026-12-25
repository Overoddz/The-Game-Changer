/* The Game Changer | Jubilee 3025: additive homepage enhancement.
   No account, payment, inventory, or tester submission endpoint is fabricated.
   Include once on the approved homepage after validating in a preview. */
(() => {
  'use strict';
  if (window.__gameChangerEnhancementsLoaded) return;
  window.__gameChangerEnhancementsLoaded = true;
  const routes = {
    marketplace: '/featured-listings.html',
    ghost: '/ghost-of-sunrise.html',
    postcards: '/postcards.html',
    join: '/join.html',
    memberships: '/memberships.html',
    education: '/education-3025.html',
    city: '/sunrise-city.html',
    grooming: '/grooming-district.html'
  };
  const style = document.createElement('style');
  style.textContent = `
    .gc-portal-solid{background:#087fba!important;color:#fff!important;border-color:#48c8f4!important}
    .gc-transmission-solid{background:#7440bc!important;color:#fff!important;border-color:#b28cf4!important}
    .gc-dialog-overlay{position:fixed;inset:0;z-index:2147483000;background:rgba(4,9,23,.85);display:grid;place-items:center;padding:16px}
    .gc-dialog{position:relative;max-width:520px;width:100%;max-height:90vh;overflow:auto;background:#101b35;color:white;border:1px solid #61d7f0;border-radius:18px;padding:26px;font:16px/1.5 system-ui,sans-serif;box-shadow:0 0 35px #19a8d255}
    .gc-dialog a,.gc-dialog button{display:inline-block;padding:10px 13px;margin:5px 5px 5px 0;border-radius:8px;border:1px solid #65d4ee;background:#155b8e;color:#fff;text-decoration:none;cursor:pointer;font:inherit}
    .gc-dialog .gc-close{position:absolute;right:10px;top:7px;background:transparent;border:0;font-size:24px;padding:2px 8px}
    .gc-dialog input{width:100%;padding:11px;border-radius:8px;margin:8px 0;color:#151b2d;background:#fff}
    .gc-ghost-help{position:fixed;right:16px;bottom:18px;z-index:2147482999;border:1px solid #72d6f4;border-radius:999px;background:#132e55;color:#fff;padding:12px 17px;font:600 15px system-ui;cursor:pointer;box-shadow:0 3px 18px #0008}
    .gc-answer{margin-top:12px;padding:12px;border-left:3px solid #6ed7f5;background:#1b3151}
  `;
  document.head.appendChild(style);
  const findLabel = (text) => [...document.querySelectorAll('a,button')].find(el =>
    el.textContent.trim().replace(/\s+/g, ' ').toLowerCase().replace(/[›»]/g,'').trim() === text.toLowerCase());
  function applyVisualFixes(){
    const portal = findLabel('Enter the Portal');
    const transmission = findLabel('Receive Transmission');
    if (portal) portal.classList.add('gc-portal-solid');
    if (transmission) transmission.classList.add('gc-transmission-solid');
    // Explore Marketplace is intentionally unchanged.
    const title = [...document.querySelectorAll('h1,h2,h3')].find(el => el.textContent.trim() === 'Major Barkley & Friends');
    if (title) title.style.transform = 'translateX(1cm)';
    const desc = [...document.querySelectorAll('p')].find(el => el.textContent.includes('Meet the crew guiding every adventure'));
    if (desc) desc.style.transform = 'translateX(1cm)';
    const crew = findLabel('Meet the Crew');
    if (crew) { const textNode = [...crew.children].find(el => el.textContent.includes('Meet the Crew')); if(textNode) textNode.style.fontSize = '.85em'; else crew.style.fontSize = '.85em'; }
  }
  function dialog(title, bodyBuilder){
    const overlay = document.createElement('div'); overlay.className = 'gc-dialog-overlay';
    const panel = document.createElement('section'); panel.className = 'gc-dialog'; panel.setAttribute('role','dialog'); panel.setAttribute('aria-modal','true');
    const heading = document.createElement('h2'); heading.textContent = title;
    panel.setAttribute('aria-label',title);
    const close = document.createElement('button'); close.className='gc-close'; close.textContent='×'; close.setAttribute('aria-label','Close');
    panel.append(close,heading); bodyBuilder(panel); overlay.append(panel);
    const previous = document.activeElement;
    const dismiss = () => {overlay.remove();document.removeEventListener('keydown',keyHandler);previous?.focus?.();};
    const keyHandler = e => {if(e.key === 'Escape') dismiss();};
    close.addEventListener('click',dismiss); overlay.addEventListener('click',e=>{if(e.target===overlay)dismiss();});
    document.addEventListener('keydown',keyHandler); document.body.append(overlay); close.focus();
    return dismiss;
  }
  function link(panel, text, href){const a=document.createElement('a');a.href=href;a.textContent=text;panel.append(a);}
  const answers = [
    ['What is Jubilee 3025?', 'A connected world for discovery, community, entertainment, and commerce.'],
    ['Where can I see listings?', 'Explore the featured marketplace. Listing availability and checkout must be confirmed before purchase.'],
    ['How do postcards work?', 'Visit Postcard Studio to create and explore two-sided designs. Sending availability depends on the connected service.'],
    ['Can I become a member?', 'Visit the Join page. Registration may be unavailable until security testing is complete.'],
    ['Where is Education 3025?', 'Explore the Education 3025 experience.'],
    ['Who are you?', 'I am the Ghost of Sunrise, your guide through the First Era. Some stories unfold only when the time is right.']
  ];
  function ghostPanel(){
    dialog('Ask the Ghost of Sunrise', panel => {
      const intro=document.createElement('p');intro.textContent='Choose a question, traveler.';panel.append(intro);
      const answer=document.createElement('div');answer.className='gc-answer';answer.setAttribute('aria-live','polite');answer.textContent='The sunrise has many paths.';
      answers.forEach(([q,a])=>{const b=document.createElement('button');b.textContent=q;b.addEventListener('click',()=>{answer.textContent=a;});panel.append(b);});
      panel.append(answer);
      link(panel,'Marketplace',routes.marketplace);link(panel,'Postcards',routes.postcards);link(panel,'Education',routes.education);link(panel,'Ghost story',routes.ghost);
    });
  }
  function testerPanel(){
    if(sessionStorage.getItem('gcTesterInvitationDismissed'))return;
    const dismiss = dialog('Become a Jubilee 3025 Founding Tester', panel=>{
      const p=document.createElement('p');p.textContent='Explore the First Era, identify bugs and suggest improvements. Tester submissions are not connected here yet; do not enter personal information.';panel.append(p);
      link(panel,'Explore the Game Changer',routes.marketplace);
      link(panel,'Visit Join',routes.join);
      const note=document.createElement('p');note.textContent='This invitation does not register or submit a bug report until a verified service is connected.';panel.append(note);
    });
    const overlay=document.querySelector('.gc-dialog-overlay');
    if(overlay){const mark=()=>sessionStorage.setItem('gcTesterInvitationDismissed','1');overlay.querySelector('.gc-close')?.addEventListener('click',mark);overlay.addEventListener('click',e=>{if(e.target===overlay)mark();});}
  }
  function init(){
    applyVisualFixes();
    const ghost=document.createElement('button');ghost.className='gc-ghost-help';ghost.textContent='Ask the Ghost';ghost.setAttribute('aria-label','Ask the Ghost of Sunrise');ghost.addEventListener('click',ghostPanel);document.body.append(ghost);
    window.setTimeout(testerPanel,25000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
