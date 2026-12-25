// Page behavior: platform order, video fallbacks, tabs, copy buttons, reveals and the vim demo.
(function () {
  // Lead with the visitor's own platform: a Windows PC gets the Windows badge
  // first and dark. Everything else keeps the Mac first.
  var p = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '').toLowerCase();
  if (p.indexOf('win') !== 0) return;
  var mac = document.querySelector('.dl[data-os="mac"]');
  var win = document.querySelector('.dl[data-os="windows"]');
  if (!mac || !win) return;
  mac.parentNode.insertBefore(win, mac);
  mac.querySelector('.dl-badge').classList.remove('is-primary');
  win.querySelector('.dl-badge').classList.add('is-primary');
})();

(function () {
  // The Plan clips loop on their own; with reduced motion they wait for a click instead.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('[data-plan-video]').forEach(function (video) {
      video.removeAttribute('autoplay');
      video.pause();
      video.controls = true;
    });
  }
})();

(function () {
  // Tabs, for the views and the ways to install: one panel at a time, arrow keys move between them.
  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function select(i, focus) {
      tabs.forEach(function (tab, j) {
        var on = j === i;
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(i); });
      tab.addEventListener('keydown', function (e) {
        var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        select((i + d + tabs.length) % tabs.length, true);
      });
    });
  });

  // Copy buttons copy the code block beside them, without the comments.
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var pre = btn.closest('.codeblock').querySelector('pre').cloneNode(true);
      pre.querySelectorAll('.c').forEach(function (c) { c.remove(); });
      var text = pre.textContent.replace(/[ \t]+$/gm, '');
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(text).then(function () {
        btn.textContent = 'Copied';
        btn.classList.add('is-copied');
        setTimeout(function () {
          btn.textContent = 'Copy';
          btn.classList.remove('is-copied');
        }, 1600);
      });
    });
  });

  // Scenes ease in as they scroll into view. Only what is still below the
  // screen is hidden, so nothing visibly fades out before it fades in.
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      entry.target.classList.remove('is-below');
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  document.querySelectorAll('[data-reveal]').forEach(function (el) {
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('is-below');
    io.observe(el);
  });
})();

(function () {
  // The vim demo: a scripted run of keys over a small list, using the same
  // rules as the app. A folded group is a stop of its own; open ones stop on
  // their tasks. It runs only while on screen, and holds one frame under
  // reduced motion.
  var root = document.querySelector('[data-vim-demo]');
  if (!root) return;
  var listEl = root.querySelector('[data-vim-list]');
  var keysEl = root.querySelector('[data-vim-keys]');
  var whatEl = root.querySelector('[data-vim-what]');
  var addEl = root.querySelector('[data-vim-add]');
  var addText = root.querySelector('[data-vim-add-text]');

  function fresh() {
    return {
      groups: [
        { name: 'Today', folded: false, tasks: ['Pay the water bill', 'Call the plumber', 'Book the dentist'] },
        { name: 'Tomorrow', folded: false, tasks: ['Pick up dry cleaning', 'Renew passport'] },
        { name: 'Saturday', folded: false, tasks: ['Clean the gutters', 'Plan the weekend trip'] }
      ],
      at: { g: 0, t: 0 },
      draft: null
    };
  }
  var st = fresh();

  // Cursor stops in order: a folded group's header (t: -1), or each open group's tasks.
  function stops() {
    var out = [];
    st.groups.forEach(function (g, gi) {
      if (g.folded) out.push({ g: gi, t: -1 });
      else g.tasks.forEach(function (_, ti) { out.push({ g: gi, t: ti }); });
    });
    return out;
  }
  function index() {
    var s = stops();
    for (var i = 0; i < s.length; i++) if (s[i].g === st.at.g && s[i].t === st.at.t) return i;
    return 0;
  }
  function go(i) {
    var s = stops();
    st.at = s[Math.max(0, Math.min(s.length - 1, i))];
  }
  function firstOf(gi) {
    return st.groups[gi].folded ? { g: gi, t: -1 } : { g: gi, t: 0 };
  }
  var act = {
    j: function () { go(index() + 1); },
    k: function () { go(index() - 1); },
    gg: function () { go(0); },
    G: function () { go(stops().length - 1); },
    '}': function () { if (st.at.g < st.groups.length - 1) st.at = firstOf(st.at.g + 1); },
    '{': function () {
      if (st.at.t > 0) st.at = firstOf(st.at.g);
      else if (st.at.g > 0) st.at = firstOf(st.at.g - 1);
    },
    za: function () {
      var g = st.groups[st.at.g];
      g.folded = !g.folded;
      st.at = firstOf(st.at.g);
    },
    zM: function () {
      st.groups.forEach(function (g) { g.folded = true; });
      st.at = { g: st.at.g, t: -1 };
    },
    zR: function () {
      st.groups.forEach(function (g) { g.folded = false; });
      if (st.at.t < 0) st.at = { g: st.at.g, t: 0 };
    }
  };

  var NEW = 'Return library books';
  var script = [
    ['j', 'Next task'],
    ['j', 'Next task'],
    ['}', 'Next group'],
    ['za', 'Fold the group'],
    ['j', 'Next task'],
    ['k', 'Back onto the folded group'],
    ['za', 'Open it again'],
    ['zM', 'Fold every group'],
    ['j', 'Next group'],
    ['zR', 'Open every group'],
    ['G', 'Last task'],
    ['{', 'Start of this group'],
    ['gg', 'First task'],
    ['o', 'New task'],
    ['type', ''],
    ['↩', 'Added'],
    ['Esc', 'Back to the list']
  ];

  function render() {
    var html = '';
    st.groups.forEach(function (g, gi) {
      var onHead = st.at.g === gi && st.at.t === -1 && st.draft === null;
      html += '<div class="vim-group' + (g.folded ? ' is-folded' : '') + (onHead ? ' is-on' : '') + '">' +
        '<span class="vim-chev"></span>' + g.name +
        (g.folded ? '<span class="vim-count">' + g.tasks.length + '</span>' : '') + '</div>';
      if (g.folded) return;
      g.tasks.forEach(function (t, ti) {
        var on = st.at.g === gi && st.at.t === ti && st.draft === null;
        html += '<div class="vim-task' + (on ? ' is-on' : '') + '"><b></b><span>' + t + '</span></div>';
      });
    });
    listEl.innerHTML = html;
    var typing = st.draft !== null;
    addEl.classList.toggle('is-on', typing);
    addText.textContent = typing ? st.draft : 'Add a task…';
    addText.classList.toggle('is-draft', typing && st.draft.length > 0);
  }
  function say(keys, what) {
    keysEl.textContent = keys || ' ';
    whatEl.textContent = what || ' ';
    keysEl.classList.remove('is-pressed');
    void keysEl.offsetWidth;
    if (keys) keysEl.classList.add('is-pressed');
  }

  render();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    act.j(); act.j(); act['}'](); act.za();
    render();
    say('za', 'Fold the group');
    return;
  }

  var step = 0, timer = null, visible = false;
  function tick() {
    timer = null;
    if (!visible) return;
    if (step >= script.length) {
      st = fresh(); step = 0;
      render(); say('', '');
      timer = setTimeout(tick, 1400);
      return;
    }
    var s = script[step++];
    var delay = 1250;
    if (s[0] === 'o') { st.draft = ''; }
    else if (s[0] === 'type') {
      var n = (st.draft || '').length;
      if (n < NEW.length) { st.draft = NEW.slice(0, n + 1); step--; delay = 55; }
      else delay = 500;
      render();
      timer = setTimeout(tick, delay);
      return;
    }
    else if (s[0] === '↩') { st.groups[0].tasks.unshift(st.draft); st.draft = ''; }
    else if (s[0] === 'Esc') { st.draft = null; st.at = { g: 0, t: 0 }; }
    else act[s[0]]();
    render();
    say(s[0], s[1]);
    timer = setTimeout(tick, delay);
  }
  if (!('IntersectionObserver' in window)) { visible = true; tick(); return; }
  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible && !timer) timer = setTimeout(tick, 600);
  }, { threshold: 0.3 }).observe(root);
})();
