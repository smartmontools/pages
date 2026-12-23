/* smartmontools — one-page website interactions */
(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;
  root.classList.add("js");

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header state ---------------------------------------------------------- */
  var header = doc.querySelector(".site-header");

  function updateHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  /* Mobile navigation ----------------------------------------------------- */
  var toggle = doc.querySelector(".nav-toggle");
  var nav = doc.getElementById("site-nav");
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll("a")) : [];

  function setNav(open) {
    if (!header || !toggle) return;
    header.classList.toggle("nav-open", open);
    doc.body.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  if (toggle && nav && header) {
    toggle.addEventListener("click", function () {
      setNav(!header.classList.contains("nav-open"));
    });

    navLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        setNav(false);
      });
    });

    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && header.classList.contains("nav-open")) {
        setNav(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 920) setNav(false);
    });

    // Close the menu if focus leaves it while open via keyboard.
    doc.addEventListener("click", function (event) {
      if (!header.classList.contains("nav-open")) return;
      if (header.contains(event.target)) return;
      setNav(false);
    });
  }

  /* Copy to clipboard ----------------------------------------------------- */
  var liveStatus = doc.getElementById("live-status");

  function fallbackCopy(text) {
    return new Promise(function (resolve, reject) {
      var area = doc.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.className = "clipboard-helper";
      doc.body.appendChild(area);
      area.select();
      area.setSelectionRange(0, text.length);
      var ok = false;
      try {
        ok = doc.execCommand("copy");
      } catch (error) {
        ok = false;
      }
      doc.body.removeChild(area);
      if (ok) resolve();
      else reject(new Error("Copy command was rejected"));
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return fallbackCopy(text);
  }

  var copyButtons = Array.prototype.slice.call(doc.querySelectorAll("[data-copy]"));

  copyButtons.forEach(function (button) {
    var timer = null;

    button.addEventListener("click", function () {
      var text = button.getAttribute("data-copy") || "";
      if (!text) return;

      copyText(text).then(function () {
        var label = button.getAttribute("aria-label") || "Copy";
        button.classList.add("is-copied");
        button.setAttribute("aria-label", "Copied");
        if (liveStatus) liveStatus.textContent = label.replace(/^Copy /, "") + " copied to clipboard";

        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          button.classList.remove("is-copied");
          button.setAttribute("aria-label", label);
        }, 1800);
      }).catch(function () {
        if (liveStatus) liveStatus.textContent = "Could not copy automatically. Select the text and copy it manually.";
      });
    });
  });

  /* Reveal on scroll ------------------------------------------------------ */
  var revealItems = Array.prototype.slice.call(doc.querySelectorAll(".reveal"));

  if (!("IntersectionObserver" in window) || reduceMotion) {
    revealItems.forEach(function (item) {
      item.classList.add("is-visible");
    });
  } else {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    revealItems.forEach(function (item) {
      revealObserver.observe(item);
    });
  }

  /* Active navigation links (header and sidebar TOC) ---------------------- */
  var sections = Array.prototype.slice.call(doc.querySelectorAll("main section[id]"));
  var sectionLinks = Array.prototype.slice.call(
    doc.querySelectorAll('.site-nav .nav-link[href^="#"], .toc-link[href^="#"]')
  );

  function linksForSection(id) {
    return sectionLinks.filter(function (link) {
      return (link.getAttribute("href") || "") === "#" + id;
    });
  }

  function clearActive() {
    sectionLinks.forEach(function (link) {
      link.classList.remove("is-active");
      link.removeAttribute("aria-current");
    });
  }

  if ("IntersectionObserver" in window && sections.length) {
    var visibleSections = {};

    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) visibleSections[entry.target.id] = true;
        else delete visibleSections[entry.target.id];
      });

      clearActive();
      // Pick the first visible section in document order.
      for (var i = 0; i < sections.length; i++) {
        var id = sections[i].id;
        var links = linksForSection(id);
        if (visibleSections[id] && links.length) {
          links.forEach(function (link) {
            link.classList.add("is-active");
            link.setAttribute("aria-current", "location");
          });
          break;
        }
      }
    }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });

    sections.forEach(function (section) {
      sectionObserver.observe(section);
    });
  }
})();
