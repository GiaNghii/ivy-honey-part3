(function () {
  "use strict";

  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));
  const tabbar = document.querySelector(".tabbar");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const storageKey = "part3-playbook-checklist";

  let activeIndex = 0;

  function panelFor(index) {
    return document.getElementById("tab-" + index);
  }

  function tabFor(index) {
    return document.getElementById("tabbtn-" + index);
  }

  function setHash(index) {
    try {
      history.replaceState(null, "", "#tab-" + index);
    } catch (error) {
      /* file:// can block history in some browsers; ignore */
    }
  }

  function scrollToPanel(index, smooth) {
    const panel = panelFor(index);
    if (!panel) return;
    const sticky = tabbar ? tabbar.offsetHeight : 0;
    const top = panel.getBoundingClientRect().top + window.scrollY - sticky - 14;
    window.scrollTo({
      top: Math.max(0, top),
      behavior: smooth && !reduceMotion ? "smooth" : "auto",
    });
  }

  function activate(index, options) {
    const opts = options || {};
    const next = Math.max(0, Math.min(panels.length - 1, Number(index)));
    if (!Number.isFinite(next)) return;

    activeIndex = next;

    tabs.forEach(function (tab, i) {
      const selected = i === next;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.tabIndex = selected ? 0 : -1;
      tab.classList.toggle("is-active", selected);
    });

    panels.forEach(function (panel, i) {
      const selected = i === next;
      panel.classList.toggle("is-active", selected);
      panel.classList.remove("panel-enter");
      if (selected && !reduceMotion && opts.animate !== false) {
        void panel.offsetWidth;
        panel.classList.add("panel-enter");
      }
    });

    if (opts.focus) {
      const activeTab = tabFor(next);
      if (activeTab) activeTab.focus({ preventScroll: true });
    }

    if (opts.scroll) {
      scrollToPanel(next, opts.smooth !== false);
    }

    if (opts.hash !== false) {
      setHash(next);
    }

    const activeTab = tabFor(next);
    if (activeTab && activeTab.parentElement) {
      const bar = activeTab.parentElement;
      if (bar.scrollWidth > bar.clientWidth) {
        const centered = activeTab.offsetLeft - (bar.clientWidth - activeTab.offsetWidth) / 2;
        const maxScroll = bar.scrollWidth - bar.clientWidth;
        bar.scrollTo({
          left: Math.max(0, Math.min(maxScroll, centered)),
          behavior: reduceMotion ? "auto" : "smooth",
        });
      }
    }
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () {
      activate(i, { scroll: true, smooth: true, hash: true });
    });

    tab.addEventListener("keydown", function (event) {
      let target = null;
      if (event.key === "ArrowRight") target = (i + 1) % tabs.length;
      if (event.key === "ArrowLeft") target = (i - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") target = 0;
      if (event.key === "End") target = tabs.length - 1;
      if (target !== null) {
        event.preventDefault();
        activate(target, { scroll: true, smooth: true, hash: true });
        tabFor(target).focus({ preventScroll: true });
      }
    });
  });

  document.querySelectorAll("[data-goto]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      const index = Number(link.getAttribute("data-goto"));
      activate(index, { scroll: true, smooth: true, hash: true, focus: true });
    });
  });

  document.querySelectorAll('.rail-list a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      const sticky = tabbar ? tabbar.offsetHeight : 0;
      const top = target.getBoundingClientRect().top + window.scrollY - sticky - 18;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: reduceMotion ? "auto" : "smooth",
      });
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    });
  });

  const printButton = document.getElementById("print-btn");
  if (printButton) {
    printButton.addEventListener("click", function () {
      window.print();
    });
  }

  function panelFromHash() {
    const hash = window.location.hash.replace("#", "");
    if (!hash) return 0;
    if (/^tab-\d+$/.test(hash)) {
      const n = Number(hash.split("-")[1]);
      if (n >= 0 && n < panels.length) return n;
    }
    const el = document.getElementById(hash);
    if (el) {
      const panel = el.closest('[role="tabpanel"]');
      if (panel) {
        const n = Number(panel.id.replace("tab-", ""));
        if (Number.isFinite(n)) return n;
      }
    }
    return 0;
  }

  function initChecklist() {
    const list = document.getElementById("checklist");
    if (!list) return;
    const boxes = Array.from(list.querySelectorAll('input[type="checkbox"]'));
    const count = document.getElementById("check-count");
    const fill = document.getElementById("check-fill");
    const label = document.getElementById("check-label");

    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (error) {
      saved = {};
    }

    boxes.forEach(function (box) {
      const id = box.getAttribute("data-check");
      if (saved[id]) box.checked = true;
      box.addEventListener("change", update);
    });

    function update() {
      const done = boxes.filter(function (box) { return box.checked; }).length;
      if (count) count.textContent = done + " / " + boxes.length;
      if (fill) fill.style.width = (done / boxes.length) * 100 + "%";
      if (label) {
        if (done === 0) label.textContent = "Chưa bắt đầu";
        else if (done < 6) label.textContent = "Đang khởi động";
        else if (done < 10) label.textContent = "Gần đủ";
        else if (done < boxes.length) label.textContent = "Sắp xong";
        else label.textContent = "Sẵn sàng nộp";
      }
      const state = {};
      boxes.forEach(function (box) {
        if (box.checked) state[box.getAttribute("data-check")] = true;
      });
      try {
        localStorage.setItem(storageKey, JSON.stringify(state));
      } catch (error) {
        /* private mode; checklist still works for the session */
      }
    }

    update();
  }

  activate(panelFromHash(), { animate: false, hash: false });
  initChecklist();

  document.querySelectorAll(".table-wrap").forEach(function (wrap) {
    const hint = document.createElement("p");
    hint.className = "table-hint";
    hint.setAttribute("aria-hidden", "true");
    hint.textContent = "Vuốt ngang để xem toàn bộ bảng →";
    wrap.parentNode.insertBefore(hint, wrap);
  });

  window.addEventListener("hashchange", function () {
    const index = panelFromHash();
    if (index !== activeIndex) {
      activate(index, { animate: true, hash: false });
    }
  });
})();
