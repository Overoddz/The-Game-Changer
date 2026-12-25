
(() => {
  "use strict";

  if (window.__jubileeLaunchFixes) return;
  window.__jubileeLaunchFixes = true;

  const css = document.createElement("style");
  css.textContent = `
    .jubilee-solid-portal {
      background: #087fba !important;
      color: #fff !important;
      border: 1px solid #48c8f4 !important;
    }
    .jubilee-solid-transmission {
      background: #7440bc !important;
      color: #fff !important;
      border: 1px solid #b28cf4 !important;
    }
    #jubilee-tester-overlay {
      position: fixed;
      inset: 0;
      z-index: 999999;
      background: rgba(3, 8, 24, .82);
      display: grid;
      place-items: center;
      padding: 20px;
    }
    #jubilee-tester-dialog {
      position: relative;
      width: min(440px, 100%);
      padding: 30px;
      border: 1px solid #56d9f2;
      border-radius: 20px;
      background: #101b35;
      color: white;
      font-family: system-ui, sans-serif;
      box-shadow: 0 0 55px #16c8ef44;
    }
    #jubilee-tester-dialog button {
      cursor: pointer;
      border-radius: 10px;
      padding: 12px 16px;
    }
    #jubilee-tester-close {
      position: absolute;
      top: 10px;
      right: 10px;
      background: transparent;
      color: white;
      border: 0;
      font-size: 25px;
    }
  `;
  document.head.appendChild(css);

  function matchesText(element, phrase) {
    return element.textContent.trim()
      .replace(/\s+/g, " ")
      .toLowerCase() === phrase.toLowerCase();
  }

  function findSmallest(phrase) {
    return [...document.querySelectorAll(
      "a, button, h1, h2, h3, p, span"
    )].find(el =>
      matchesText(el, phrase) &&
      ![...el.children].some(child => matchesText(child, phrase))
    );
  }

  function applyCorrections() {
    const portal = findSmallest("Enter the Portal ›") ||
                   findSmallest("Enter the Portal");
    const transmission = findSmallest("Receive Transmission");

    if (portal) portal.classList.add("jubilee-solid-portal");
    if (transmission) {
      transmission.classList.add("jubilee-solid-transmission");
    }

    // Explore Marketplace is deliberately untouched.

    const title = findSmallest("Major Barkley & Friends");
    const description = findSmallest(
      "Meet the crew guiding every adventure across the Jubilee 3025 universe."
    );
    const crew = findSmallest("Meet the Crew ›") ||
                 findSmallest("Meet the Crew");

    if (title) {
      title.style.transform = "translateX(1cm)";
    }
    if (description) {
      description.style.transform = "translateX(1cm)";
    }
    if (crew) {
      crew.style.fontSize = "0.85em";
    }
  }

  function showTesterPopup() {
    if (sessionStorage.getItem("jubileeTesterDismissed")) return;

    const overlay = document.createElement("div");
    overlay.id = "jubilee-tester-overlay";
    overlay.innerHTML = `
      <section id="jubilee-tester-dialog"
        role="dialog" aria-modal="true"
        aria-labelledby="jubilee-tester-title">
        <button id="jubilee-tester-close"
          aria-label="Close invitation">×</button>
        <h2 id="jubilee-tester-title">
          Become a Jubilee 3025 Founding Tester!
        </h2>
        <p>Explore The Game Changer, report bugs,
          suggest improvements, and help shape the First Era.</p>
        <p>Tester registration and bug reporting
          are being connected.</p>
        <button id="jubilee-tester-explore">
          Explore The Game Changer
        </button>
      </section>
    `;

    const dismiss = () => {
      sessionStorage.setItem("jubileeTesterDismissed", "1");
      overlay.remove();
      document.removeEventListener("keydown", onEscape);
    };

    const onEscape = event => {
      if (event.key === "Escape") dismiss();
    };

    document.body.appendChild(overlay);
    document.getElementById("jubilee-tester-close")
      .addEventListener("click", dismiss);
    document.getElementById("jubilee-tester-explore")
      .addEventListener("click", dismiss);
    document.addEventListener("keydown", onEscape);
    document.getElementById("jubilee-tester-close").focus();
  }

  function initialize() {
    applyCorrections();
    window.setTimeout(showTesterPopup, 25000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, {
      once: true
    });
  } else {
    initialize();
  }
})();
