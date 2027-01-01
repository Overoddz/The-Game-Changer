/* Additive Major Barkley YouTube music attachment for Postcard Studio. */
(() => {
  'use strict';
  const channel = 'https://www.youtube.com/@MajorBarkley/videos';
  const musicLabel = [...document.querySelectorAll('label.field')].find(el => el.querySelector('span')?.textContent.trim() === 'Music');
  if (!musicLabel) return;
  const original = musicLabel.querySelector('select');
  if (original) original.remove();
  const hint = document.createElement('p');
  hint.className = 'small';
  hint.textContent = 'Choose a video from Major Barkley’s channel, then paste its YouTube link. Playback starts only when the recipient presses Play.';
  const browse = document.createElement('a');
  browse.href = channel; browse.target = '_blank'; browse.rel = 'noopener noreferrer';
  browse.textContent = 'Browse Major Barkley songs ↗';
  const input = document.createElement('input');
  input.id = 'barkley-music-url'; input.type = 'url'; input.placeholder = 'Paste a YouTube video link';
  input.setAttribute('aria-label', 'Major Barkley YouTube video link');
  const preview = document.createElement('button');
  preview.type = 'button'; preview.className = 'btn secondary'; preview.textContent = 'Preview music';
  const player = document.createElement('div');
  player.id = 'barkley-music-player'; player.style.marginTop = '12px';
  const note = document.createElement('p'); note.className = 'small'; note.setAttribute('role','status');
  musicLabel.append(hint, browse, input, preview, player, note);
  function videoId(value) {
    try {
      const u = new URL(value);
      const host = u.hostname.toLowerCase();
      let id = '';
      if (host === 'youtu.be' || host === 'www.youtu.be') id = u.pathname.split('/')[1] || '';
      else if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com' || host === 'www.youtube-nocookie.com') {
        id = u.pathname === '/watch' ? u.searchParams.get('v') || '' : (/^\/(shorts|embed|live)\//.test(u.pathname) ? u.pathname.split('/')[2] || '' : '');
      }
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
    } catch { return ''; }
  }
  function show(id) {
    player.replaceChildren();
    if (!id) { note.textContent = 'Choose a valid YouTube video link.'; return; }
    const frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id;
    frame.title = 'Major Barkley music video'; frame.loading = 'lazy';
    frame.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share';
    frame.allowFullscreen = true; frame.style.width = '100%'; frame.style.aspectRatio = '16 / 9';
    frame.style.border = '0'; frame.style.borderRadius = '12px';
    player.append(frame); note.textContent = 'Video attached. YouTube may restrict embedding for some videos.';
  }
  preview.addEventListener('click', () => show(videoId(input.value.trim())));
  const fromHash = () => {
    if (!location.hash.startsWith('#card=')) return;
    try {
      const d = JSON.parse(decodeURIComponent(location.hash.slice(6)));
      if (typeof d.barkleyVideoId === 'string' && /^[A-Za-z0-9_-]{11}$/.test(d.barkleyVideoId)) {
        input.value = 'https://www.youtube.com/watch?v=' + d.barkleyVideoId;
        show(d.barkleyVideoId);
      }
    } catch { /* original Studio handles invalid cards */ }
  };
  fromHash();
  const create = document.getElementById('create');
  if (create) create.addEventListener('click', () => {
    const id = videoId(input.value.trim());
    if (!id) { if (input.value.trim()) note.textContent = 'Music not attached: invalid YouTube link.'; return; }
    const urlBox = document.getElementById('url');
    if (!urlBox?.value) return;
    try {
      const u = new URL(urlBox.value);
      if (!u.hash.startsWith('#card=')) return;
      const d = JSON.parse(decodeURIComponent(u.hash.slice(6)));
      d.barkleyVideoId = id;
      u.hash = 'card=' + encodeURIComponent(JSON.stringify(d));
      if (u.href.length > 2500) { note.textContent = 'Music could not be attached: share link is too long.'; return; }
      urlBox.value = u.href;
      note.textContent = 'Music included in the share link.';
    } catch { note.textContent = 'Could not attach music to the share link.'; }
  });
  input.addEventListener('input', () => {
    const box = document.getElementById('url');
    if (box) box.value = '';
    player.replaceChildren(); note.textContent = '';
  });
})();
// Major Barkley featured music selection
(() => {
  const tracks = [
    ["The Future is Calling", "RJ6z7R1a_1A"],
    ["DJ BARK - Your Time Is Upon Us", "ZCRntV6uLWo"],
    ["The Rigged Carnival", "hojqAcyAYgU"],
    ["Golden Nuts Are Shining So Bright", "GfeIBWlsN4M"]
  ];

  function init() {
    const field = document.querySelector(
      'input[type="url"], input[placeholder*="YouTube"]'
    );
    if (!field || document.getElementById("barkleyTracks")) return;

    const select = document.createElement("select");
    select.id = "barkleyTracks";
    select.setAttribute("aria-label", "Choose Major Barkley music");

    select.add(new Option("Choose Major Barkley music", ""));

    tracks.forEach(([title, id]) => {
      select.add(new Option(title, id));
    });

    select.addEventListener("change", () => {
      if (!select.value) return;
      field.value = "https://www.youtube.com/watch?v=" + select.value;
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.dispatchEvent(new Event("change", { bubbles: true }));
    });

    field.parentElement.insertBefore(select, field);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
