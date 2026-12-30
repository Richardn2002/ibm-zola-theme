/* IBM Research blog theme - minimal UI behaviors.
 *
 * Contains only presentation logic:
 *  - masthead search field open/close, and the in-browser search over Zola's
 *    Fuse index (no server involved)
 *  - mobile hamburger drawer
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
        openBtn.setAttribute("aria-expanded", "true");
        focusInput();
        search.schedule();
      });
    }
    /* The field is `visibility: hidden` until the open class is applied, and a
       hidden element cannot take focus. Its own `transition: all` animates the
       inherited `visibility` as well, so it only becomes focusable a frame or
       two later: try now, then again on the next frames. */
    function focusInput() {
      if (!input) return;
      input.focus();
      if (document.activeElement === input) return;
      window.requestAnimationFrame(function () {
        input.focus();
        if (document.activeElement !== input) window.setTimeout(function () { input.focus(); }, 150);
      });
    }
    function closeSearch() {
      mh.classList.remove("mh--search-open");
      if (overlay) overlay.setAttribute("aria-hidden", "true");
      if (openBtn) {
        openBtn.setAttribute("aria-expanded", "false");
        openBtn.focus();
      }
      search.hide();
    }
    if (closeBtn) closeBtn.addEventListener("click", closeSearch);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mh.classList.contains("mh--search-open")) closeSearch();
    });
    /* a click outside the masthead (the results panel lives inside it) closes
       the field, the way the reference site behaves */
    document.addEventListener("click", function (e) {
      if (mh.classList.contains("mh--search-open") && !mh.contains(e.target)) closeSearch();
    });

    /* --------------------------------------------------------- search -- */
    /* Zola writes `search_index.<language>.json` (Fuse format) when the site
       sets `build_search_index = true` and `index_format = "fuse_json"`. The
       index and fuse.js are fetched the first time the field is opened, so a
       page that is never searched from pays nothing. Fuse matches character
       by character, which is what Chinese needs. */
    var search = (function () {
      var panel = document.getElementById("mh-results");
      var statusEl = panel ? panel.querySelector(".mh__results-status") : null;
      var listEl = panel ? panel.querySelector(".mh__results-list") : null;
      var labels = {
        result: overlay.getAttribute("data-search-result") || "%d result",
        results: overlay.getAttribute("data-search-results") || "%d results",
        empty: overlay.getAttribute("data-search-no-results") || "No results",
        error: overlay.getAttribute("data-search-error") || "Search is unavailable"
      };
      var MAX_RESULTS = 8;
      var MAX_SCORE = 0.6;   /* Fuse scores run 0 (exact) to 1; past this it is noise */
      var loading = null;   /* promise of the Fuse instance */
      var timer = null;
      var composing = false; /* an IME is composing: wait for compositionend */
      var hits = [];         /* the rendered results */
      var active = -1;

      if (!panel || !input) return { schedule: function () {}, hide: function () {} };

      function load() {
        if (loading) return loading;
        loading = Promise.all([
          import(overlay.getAttribute("data-search-lib")).then(function (m) { return m.default || m.Fuse; }),
          fetch(overlay.getAttribute("data-search-index")).then(function (r) {
            if (!r.ok) throw new Error("search index: " + r.status);
            return r.json();
          })
        ]).then(function (parts) {
          return new parts[0](parts[1], {
            keys: [{ name: "title", weight: 2 }, { name: "body", weight: 1 }],
            includeScore: true,
            ignoreLocation: true,   /* a match late in a long post is as good as an early one */
            threshold: 0.3
          });
        });
        return loading;
      }

      function terms(query) {
        return query.toLowerCase().split(/\s+/).filter(function (t) { return t.length > 0; });
      }

      /* One term: Fuse's own ranking. Several terms: the posts that contain
         every term, ranked by the summed score; if no post has them all, the
         posts that contain any of them, ranked by the average. Loose matches
         (a high score) are dropped either way. */
      function find(fuse, words) {
        var lists = words.map(function (w) {
          return fuse.search(w).filter(function (hit) { return hit.score <= MAX_SCORE; });
        });
        if (lists.length < 2) return lists[0] || [];

        var byUrl = {};
        lists.forEach(function (list, i) {
          list.forEach(function (hit) {
            var entry = byUrl[hit.item.url] || (byUrl[hit.item.url] = { item: hit.item, score: 0, count: 0 });
            entry.score += hit.score;
            entry.count += 1;
          });
        });
        var all = Object.keys(byUrl).map(function (url) { return byUrl[url]; });
        var every = all.filter(function (e) { return e.count === lists.length; });
        var chosen = every.length ? every : all;
        return chosen
          .map(function (e) {
            return { item: e.item, score: every.length ? e.score : e.score / e.count };
          })
          .sort(function (a, b) { return a.score - b.score; });
      }

      /* a window of the body around the first hit, whitespace collapsed */
      function excerpt(body, words) {
        var text = (body || "").replace(/\s+/g, " ");
        var lower = text.toLowerCase();
        var at = -1;
        words.forEach(function (w) {
          var i = lower.indexOf(w);
          if (i !== -1 && (at === -1 || i < at)) at = i;
        });
        var start = at === -1 ? 0 : Math.max(0, at - 24);
        var end = Math.min(text.length, start + 140);
        return (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
      }

      /* text nodes and <mark> elements, never innerHTML: the query is user input */
      function highlight(el, text, words) {
        var lower = text.toLowerCase();
        var i = 0;
        while (i < text.length) {
          var hit = -1;
          var len = 0;
          words.forEach(function (w) {
            var j = lower.indexOf(w, i);
            if (j !== -1 && (hit === -1 || j < hit)) { hit = j; len = w.length; }
          });
          if (hit === -1) { el.appendChild(document.createTextNode(text.slice(i))); return; }
          if (hit > i) el.appendChild(document.createTextNode(text.slice(i, hit)));
          var mark = document.createElement("mark");
          mark.textContent = text.slice(hit, hit + len);
          el.appendChild(mark);
          i = hit + len;
        }
      }

      function show(status) {
        statusEl.textContent = status;
        panel.hidden = false;
      }

      function render(found, words) {
        listEl.textContent = "";
        hits = [];
        active = -1;
        found.slice(0, MAX_RESULTS).forEach(function (hit) {
          var doc = hit.item;
          if (!doc.title) return;   /* the listing page itself is in the index */
          var li = document.createElement("li");
          li.className = "mh__result";
          var link = document.createElement("a");
          link.className = "mh__result-link";
          link.href = doc.url;
          var title = document.createElement("span");
          title.className = "mh__result-title";
          highlight(title, doc.title, words);
          link.appendChild(title);
          var body = document.createElement("span");
          body.className = "mh__result-excerpt";
          highlight(body, excerpt(doc.body, words), words);
          link.appendChild(body);
          li.appendChild(link);
          listEl.appendChild(li);
          hits.push(link);
        });
        var count = hits.length;
        var label = count === 1 ? labels.result : labels.results;
        show(count ? label.replace("%d", String(count)) : labels.empty);
      }

      function setActive(index) {
        if (!hits.length) return;
        active = (index + hits.length) % hits.length;
        hits.forEach(function (link, i) {
          link.parentNode.classList.toggle("is-active", i === active);
        });
        hits[active].scrollIntoView({ block: "nearest" });
      }

      function run() {
        var query = input.value.trim();
        if (!query) { hide(); return; }
        load().then(function (fuse) {
          if (query !== input.value.trim()) return;   /* a newer keystroke won */
          var words = terms(query);
          render(find(fuse, words), words);
        }).catch(function () {
          listEl.textContent = "";
          hits = [];
          show(labels.error);
        });
      }

      function schedule() {
        window.clearTimeout(timer);
        timer = window.setTimeout(run, 120);
      }

      function hide() {
        panel.hidden = true;
        listEl.textContent = "";
        hits = [];
        active = -1;
      }

      input.addEventListener("compositionstart", function () { composing = true; });
      input.addEventListener("compositionend", function () { composing = false; schedule(); });
      input.addEventListener("input", function () { if (!composing) schedule(); });
      input.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") { setActive(active + 1); e.preventDefault(); }
        else if (e.key === "ArrowUp") { setActive(active - 1); e.preventDefault(); }
        else if (e.key === "Enter" && hits.length) {
          hits[active === -1 ? 0 : active].click();
          e.preventDefault();
        }
      });
      listEl.addEventListener("mousemove", function (e) {
        var i = hits.indexOf(e.target.closest(".mh__result-link"));
        if (i !== -1 && i !== active) setActive(i);
      });

      return { schedule: schedule, hide: hide };
    })();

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
  /* the groups render open (desktop shows the links); on small screens they
     start collapsed and behave as accordions */
  var compactFooter = window.matchMedia && window.matchMedia("(max-width: 41.98rem)").matches;
  document.querySelectorAll(".js-footer-acc").forEach(function (btn) {
    var initial = btn.closest("c4d-footer-nav-group");
    if (initial && compactFooter) {
      initial.removeAttribute("open");
      btn.setAttribute("aria-expanded", "false");
    }
    btn.addEventListener("click", function () {
      var group = btn.closest("c4d-footer-nav-group");
      if (!group) return;
      var open = group.hasAttribute("open");
      if (open) group.removeAttribute("open");
      else group.setAttribute("open", "");
      btn.setAttribute("aria-expanded", open ? "false" : "true");
    });
  });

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
