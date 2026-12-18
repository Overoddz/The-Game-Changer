/* The Game Changer: visible draft terms banner. Add to index.html using <script src="referral-notices.js" defer></script> before </body>. */
(()=>{'use strict';if(document.getElementById('gc-referral-disclosure'))return;
const banner=document.createElement('aside');banner.id='gc-referral-disclosure';banner.setAttribute('aria-label','Referral program disclosure');
banner.style.cssText='all:revert;display:block;box-sizing:border-box;margin:24px auto;padding:16px 18px;max-width:1050px;background:#102849;color:#f3fbff;border:2px solid #60dcf1;border-radius:14px;font:15px/1.5 system-ui,Arial,sans-serif;';
const title=document.createElement('strong');title.textContent='THE GAME CHANGER · REFERRAL REWARDS (DRAFT)';
const desc=document.createElement('p');desc.textContent='Free 3% publisher / 9% house · Premium 5% / 7% · Premium Plus 6% / 6%. Seller receives 88% of the eligible commission calculation amount. Rewards require verified, qualifying sales. Only the last eligible referrer earns one publisher reward per sale. No guaranteed earnings. Rewards are not active.';
const link=document.createElement('a');link.href='referral-terms.html';link.textContent='Read the full referral terms';link.style.cssText='color:#8cf4ff;text-decoration:underline;';banner.append(title,desc,link);
const main=document.querySelector('main');if(main)main.append(banner);else document.body.append(banner);
})();
