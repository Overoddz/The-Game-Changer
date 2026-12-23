(() => {
  const garagePath = "/island-powersports-garage.html";

  function updateDealerLinks() {
    document.querySelectorAll("a[href]").forEach(link => {
      const href = link.getAttribute("href") || "";

      if (
        href.includes("islandpowersports.com") ||
        link.textContent.trim() === "Browse dealer inventory ↗" ||
        link.textContent.trim() === "View dealer listing ↗"
      ) {
        link.href = garagePath;
        link.removeAttribute("target");
        link.removeAttribute("rel");
        link.textContent = "Visit Island Powersports Garage";
      }
    });
  }

  updateDealerLinks();

  const observer = new MutationObserver(updateDealerLinks);
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
})();
