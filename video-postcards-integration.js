/* Additive Video Postcards UI for the existing Postcard Studio.
   Load after the existing inline script. Requires same-origin Worker API.
   Does not redeem credits or claim to send postcards until server-side
   creation/authentication are integrated. */
(() => {
  'use strict';
  const editor = document.querySelector('.editor');
  if (!editor || document.getElementById('gc-video-postcards')) return;
  const section = document.createElement('section');
  section.id = 'gc-video-postcards';
  section.setAttribute('aria-label', 'Video postcard templates');
  section.style.cssText = 'margin-top:24px;padding:18px;border:1px solid #6b8eae;border-radius:14px;background:#08192c';
  const heading = document.createElement('h2');
  heading.textContent = 'Video Postcards';
  const info = document.createElement('p');
  info.textContent = 'Loading approved video templates…';
  info.setAttribute('role', 'status');
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Choose video postcard');
  select.disabled = true;
  const video = document.createElement('video');
  video.controls = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.style.cssText = 'width:100%;max-height:260px;margin-top:12px;border-radius:10px';
  section.append(heading, info, select, video);
  editor.append(section);
  const api = '/api/video-postcards';
  async function getJSON(path) {
    const response = await fetch(api + path, {credentials:'same-origin'});
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  }
  async function load() {
    try {
      const result = await getJSON('/templates');
      const templates = Array.isArray(result.templates) ? result.templates : [];
      select.replaceChildren();
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = 'Select a video';
      select.append(placeholder);
      for (const t of templates) {
        if (!/^[a-f0-9-]{36}$/.test(t.id || '')) continue;
        const option = document.createElement('option');
        option.value = t.id;
        option.textContent = String(t.title || 'Video template');
        select.append(option);
      }
      select.disabled = select.options.length < 2;
      info.textContent = select.disabled ? 'No approved video templates available yet.' : 'Choose a video to preview.';
      try {
        const allowance = await getJSON('/allowance');
        info.textContent += ` Annual allowance: ${allowance.used || 0} of ${allowance.annualLimit || 0} used.`;
      } catch { info.textContent += ' Sign in to view your annual allowance.'; }
    } catch {
      info.textContent = 'Video service is not connected to this preview yet. Existing postcards remain available.';
    }
  }
  select.addEventListener('change', () => {
    video.pause();
    video.removeAttribute('src');
    if (select.value) video.src = api + '/media/' + select.value;
    video.load();
  });
  load();
})();
