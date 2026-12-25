
(() => {
  "use strict";
  if (window.gameChangerToolsLoaded) return;
  window.gameChangerToolsLoaded = true;

  function start() {
    const style = document.createElement("style");
    style.textContent = `
      #gcTools {
        position:fixed;bottom:16px;right:16px;z-index:9998;
        font:14px system-ui;color:white;
      }
      #gcTools button {
        padding:10px 14px;margin:3px;border-radius:12px;
        border:1px solid #55d9ff;background:#15285d;
        color:white;cursor:pointer;
      }
      #gcPanel {
        background:#0b1532;border:1px solid #f7c948;
        border-radius:16px;padding:16px;margin-bottom:8px;
        width:min(350px,calc(100vw - 32px));
        max-height:65vh;overflow:auto;
      }
      #gcPanel[hidden] {display:none}
      #gcPanel input {width:100%;padding:10px;color:#111}
      #gcPanel video {width:100%;max-height:200px}
    `;
    document.head.append(style);

    const root = document.createElement("aside");
    root.id = "gcTools";
    root.innerHTML = `
      <div id="gcPanel" hidden></div>
      <button data-action="ghost">Ask the Ghost</button>
      <button data-action="music">Major Barkley ♪</button>
      <button data-action="scan">Quick Scan</button>
    `;
    document.body.append(root);

    const panel = root.querySelector("#gcPanel");
    let camera = null;

    function stopCamera() {
      if (camera) camera.getTracks().forEach(t => t.stop());
      camera = null;
    }

    function show(html) {
      stopCamera();
      panel.innerHTML =
        '<button data-action="close">Close ×</button>' + html;
      panel.hidden = false;
    }

    const answers = {
      marketplace: "Explore the Marketplace for vehicles and products.",
      postcards: "Create and flip postcards in the Postcard Studio.",
      selling: "Visit the seller area to create a listing when your account is enabled.",
      identity: "I follow the sunrise. My story remains a mystery."
    };

    root.addEventListener("click", async event => {
      const button = event.target.closest("[data-action]");
      if (!button) return;
      const action = button.dataset.action;

      if (action === "close") {
        stopCamera();
        panel.hidden = true;
      }

      if (action === "ghost") {
        show(`
          <h3>Ghost of Sunrise · Q&A</h3>
          <p>Welcome, traveler. Ask me about Jubilee 3025.</p>
          <button data-answer="marketplace">Marketplace</button>
          <button data-answer="postcards">Postcards</button>
          <button data-answer="selling">Selling</button>
          <button data-answer="identity">Who are you?</button>
          <p id="gcAnswer" role="status"></p>
        `);
      }

      if (action === "music") {
        show(`
          <h3>Major Barkley · The Immortal Strike</h3>
          <iframe title="Major Barkley - The Immortal Strike" src="https://www.youtube-nocookie.com/embed/OvcQU3Fj718" width="100%" height="205" style="border:0;border-radius:10px" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></iframe>
        `);
      }

      if (action === "scan") {
        show(`
          <h3>Quick Product Scan</h3>
          <button data-action="camera">Start camera</button>
          <video id="gcCamera" autoplay muted playsinline></video>
          <p>Barcode or product code</p>
          <input id="gcCode" placeholder="Enter product code">
          <p id="gcScanStatus" role="status"></p>
        `);
      }

      if (action === "camera") {
        const status = panel.querySelector("#gcScanStatus");
        const video = panel.querySelector("#gcCamera");

        try {
          camera = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" },
            audio: false
          });
          video.srcObject = camera;

          if (!("BarcodeDetector" in window)) {
            status.textContent =
              "Automatic scanning unavailable. Enter code manually.";
            return;
          }

          const detector = new BarcodeDetector();
          status.textContent = "Point camera at a barcode.";

          for (let i = 0; i < 80 && camera; i++) {
            const found = await detector.detect(video);
            if (found.length) {
              panel.querySelector("#gcCode").value =
                found[0].rawValue;
              status.textContent = "Barcode captured.";
              stopCamera();
              break;
            }
            await new Promise(r => setTimeout(r, 250));
          }
        } catch {
          status.textContent =
            "Camera unavailable. Enter code manually.";
          stopCamera();
        }
      }
    });

    root.addEventListener("click", event => {
      const button = event.target.closest("[data-answer]");
      if (!button) return;
      panel.querySelector("#gcAnswer").textContent =
        answers[button.dataset.answer] || "";
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, {
      once: true
    });
  } else {
    start();
  }
})();
