/* IBM Research blog theme - minimal UI behaviors.
 *
 * Contains only presentation logic:
 *  - masthead search field open/close (search itself is not implemented)
 *  - mobile hamburger drawer
 *  - blog listing search box clear button (filtering is not implemented)
 *  - sticky table-of-contents scroll-spy + mobile TOC "select" jumps
 */
(function () {
  "use strict";

  /* ------------------------------------------------- masthead search bar */
  var mh = document.getElementById("mh");
  if (mh) {
    var openBtn = mh.querySelector(".js-mh-search-open");
    var closeBtn = mh.querySelector(".js-mh-search-close");
    var overlay = mh.querySelector(".mh__search-overlay");
    var input = overlay ? overlay.querySelector("input") : null;
    if (openBtn && overlay) {
      openBtn.addEventListener("click", function () {
        mh.classList.add("mh--search-open");
        overlay.setAttribute("aria-hidden", "false");
        if (input) input.focus();
      });
    }
    function closeSearch() {
      mh.classList.remove("mh--search-open");
      if (overlay) overlay.setAttribute("aria-hidden", "true");
      if (openBtn) openBtn.focus();
    }
    if (closeBtn) closeBtn.addEventListener("click", closeSearch);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mh.classList.contains("mh--search-open")) closeSearch();
    });

    /* ------------------------------------------------ hamburger drawer */
    var burger = mh.querySelector(".js-mh-burger");
    var drawer = mh.querySelector(".mh__drawer");
    var scrim = mh.querySelector(".mh__scrim");
    if (burger && drawer) {
      var setDrawer = function (open) {
        mh.classList.toggle("mh--drawer-open", open);
        burger.setAttribute("aria-expanded", open ? "true" : "false");
        burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        drawer.setAttribute("aria-hidden", open ? "false" : "true");
      };
      burger.addEventListener("click", function () {
        setDrawer(!mh.classList.contains("mh--drawer-open"));
      });
      if (scrim) scrim.addEventListener("click", function () { setDrawer(false); });
    }
  }

  /* ------------------------------------------------ footer accordion */
  document.querySelectorAll(".js-footer-acc").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var group = btn.closest("c4d-footer-nav-group");
      if (!group) return;
      var open = group.hasAttribute("open");
      if (open) group.removeAttribute("open");
      else group.setAttribute("open", "");
      btn.setAttribute("aria-expanded", open ? "false" : "true");
    });
  });

  /* ------------------------------------- listing search box: clear button */
  var listingSearch = document.querySelector(".js-listing-search");
  if (listingSearch) {
    var clear = document.querySelector(".js-listing-search-clear");
    var toggleClear = function () {
      if (!clear) return;
      clear.classList.toggle("cds--search-close--hidden", listingSearch.value.length === 0);
    };
    listingSearch.addEventListener("input", toggleClear);
    if (clear)
      clear.addEventListener("click", function () {
        listingSearch.value = "";
        toggleClear();
        listingSearch.focus();
      });
  }

  /* --------------------------------------------------------- TOC behaviors */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".js-toc-link"));
  var tocSelect = document.querySelector("#toc-select");

  if (tocSelect) {
    tocSelect.addEventListener("change", function () {
      var el = document.getElementById(tocSelect.value);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  if (tocLinks.length) {
    var sections = tocLinks
      .map(function (a) {
        var el = document.getElementById(a.getAttribute("data-toc-id"));
        return el ? { link: a, el: el } : null;
      })
      .filter(Boolean);

    var activate = function (current) {
      tocLinks.forEach(function (a) {
        a.classList.toggle("D2BBz", a === current);
        if (a === current && tocSelect) tocSelect.value = a.getAttribute("data-toc-id");
      });
    };
    if (sections.length) activate(sections[0].link);

    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var pos = window.scrollY + 4 * 16 + 12; /* below masthead, small lead */
        var current = sections[0];
        for (var k = 0; k < sections.length; k++) {
          if (sections[k].el.offsetTop <= pos) current = sections[k];
          else break;
        }
        if (current) activate(current.link);
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
})();
