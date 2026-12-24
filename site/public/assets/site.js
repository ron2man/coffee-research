// Market choice (auto-detect with manual override), the Picker component, and analytics events.
// Events go to GA4 (gtag) only when the page loaded it (production builds, not opted out with
// ?notrack). Their parameters need custom dimensions in site/analytics.json (docs/deploy.md).
(function () {
  var KEY = 'market';
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } }

  // Root page: send the reader to their market, remembered choice first (manual links stay visible).
  function chooseMarket() {
    if (!document.body.classList.contains('chooser')) return;
    var known = Array.prototype.map.call(document.querySelectorAll('[data-market]'), function (a) { return a.getAttribute('data-market'); });
    var chosen = get();
    if (!chosen || known.indexOf(chosen) === -1) {
      var langs = (navigator.languages || [navigator.language || '']).join(',').toLowerCase();
      chosen = /en-gb|en-uk/.test(langs) && known.indexOf('en-gb') !== -1 ? 'en-gb' : known[0];
    }
    if (chosen) location.replace('/' + chosen + '/');
  }
  document.addEventListener('DOMContentLoaded', chooseMarket);

  // A link to a collapsed section (#how-made) opens it, in browsers that don't do so themselves.
  function openTarget() {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && target.tagName === 'DETAILS') target.open = true;
  }
  document.addEventListener('DOMContentLoaded', openTarget);
  window.addEventListener('hashchange', openTarget);

  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('[data-market]');
    if (link) set(link.getAttribute('data-market'));
  });

  // GA4 custom events (rebuild-spec 9): affiliate_click, tool_complete, scroll_depth.
  function track(name, params) {
    if (!window.gtag) return;
    var page = document.body.getAttribute('data-page');
    if (page) params.page_id = page;
    window.gtag('event', name, params);
  }
  var toolState = {};

  document.addEventListener('click', function (event) {
    // Every offer link, affiliate or a plain store link (data-link-type), so buying intent shows before programs exist.
    var link = event.target.closest && event.target.closest('a[data-product][data-seller]');
    if (!link) return;
    track('affiliate_click', {
      product_id: link.getAttribute('data-product'),
      seller: link.getAttribute('data-seller'),
      market: link.getAttribute('data-market'),
      position: link.getAttribute('data-position'),
      link_type: link.getAttribute('data-link-type') || 'affiliate',
      tool_state: toolState[link.getAttribute('data-product')] || 'none'
    });
  });

  function scrollDepth() {
    if (!document.body.getAttribute('data-page')) return;
    var marks = [25, 50, 75, 100];
    var sent = {};
    function check() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.round((window.scrollY / max) * 100) : 100;
      marks.forEach(function (m) {
        if (pct >= m && !sent[m]) { sent[m] = true; track('scroll_depth', { percent: m }); }
      });
    }
    window.addEventListener('scroll', check, { passive: true });
  }

  function matches(when, answers) {
    return Object.keys(when).every(function (k) { return answers[k] === when[k]; });
  }
  // [value, label, showIf]: hidden once a showIf question is answered with a value it doesn't list;
  // shown until then. Same rule as optionVisible in engine/state/tools.mjs; a test keeps them equal.
  function optionVisible(option, answers) {
    var showIf = option[2];
    if (!showIf) return true;
    return Object.keys(showIf).every(function (k) {
      return answers[k] === undefined || [].concat(showIf[k]).indexOf(answers[k]) !== -1;
    });
  }
  function resultFor(tool, answers) {
    var rule = tool.rules.filter(function (r) { return matches(r.when, answers); })[0];
    return rule ? rule.result : tool['default'];
  }
  // The result once the answers given settle it: every way of answering the remaining questions
  // (with the options each would show) leads to the same result. null while it is still open.
  // Tools are small (a few thousand answer sets at most), so this checks them all.
  function decidedResult(tool, answers) {
    var found = null;
    var open = false;
    (function walk(i, a) {
      if (open) return;
      if (i === tool.questions.length) {
        // A completion that would hide an answer already given isn't one the reader can reach.
        var valid = tool.questions.every(function (q) {
          if (answers[q.key] === undefined) return true;
          var opt = q.options.filter(function (o) { return o[0] === a[q.key]; })[0];
          return !opt || optionVisible(opt, a);
        });
        if (!valid) return;
        var r = resultFor(tool, a);
        if (found === null) found = r; else if (r !== found) open = true;
        return;
      }
      var q = tool.questions[i];
      if (a[q.key] !== undefined) { walk(i + 1, a); return; }
      q.options.forEach(function (o) {
        if (open || !optionVisible(o, a)) return;
        var next = {};
        Object.keys(a).forEach(function (k) { next[k] = a[k]; });
        next[q.key] = o[0];
        walk(i + 1, next);
      });
    })(0, answers);
    return open ? null : found;
  }
  window.YCSPicker = { optionVisible: optionVisible, resultFor: resultFor, decidedResult: decidedResult };

  var pickerCount = 0;
  // One fieldset of radio buttons per question, built once. Changing an answer hides the options it
  // rules out (and clears them if chosen). The result appears as soon as the answers settle it; the
  // questions that could no longer change it are folded away until an answer reopens them.
  function mountPicker(root) {
    var tool = JSON.parse(root.querySelector('.picker-data').textContent);
    var prefix = 'pk' + (++pickerCount) + '-';
    var answers = {};
    var lastResult = null;
    var started = false;
    var groups = {};
    var form = document.createElement('div');
    form.className = 'picker-questions';
    var result = document.createElement('div');
    result.className = 'picker-result';
    result.setAttribute('role', 'status');
    result.setAttribute('aria-live', 'polite');
    result.hidden = true;
    var inputs = [];

    tool.questions.forEach(function (q, i) {
      var group = document.createElement('fieldset');
      group.className = 'picker-q';
      var legend = document.createElement('legend');
      legend.textContent = (i + 1) + '. ' + q.text;
      group.appendChild(legend);
      var opts = document.createElement('div');
      opts.className = 'picker-opts';
      q.options.forEach(function (o) {
        var label = document.createElement('label');
        label.className = 'picker-opt';
        var input = document.createElement('input');
        input.type = 'radio';
        input.name = prefix + q.key;
        input.value = o[0];
        input.addEventListener('change', function () {
          if (!input.checked) return;
          if (!started) { started = true; track('tool_start', { tool_id: tool.id }); }
          answers[q.key] = o[0];
          update();
        });
        var text = document.createElement('span');
        text.textContent = o[1];
        label.appendChild(input);
        label.appendChild(text);
        opts.appendChild(label);
        inputs.push({ q: q, o: o, input: input, label: label });
      });
      group.appendChild(opts);
      groups[q.key] = group;
      form.appendChild(group);
    });
    root.appendChild(form);
    root.appendChild(result);

    function update() {
      inputs.forEach(function (it) {
        var visible = optionVisible(it.o, answers);
        it.label.hidden = !visible;
        it.input.disabled = !visible;
        if (!visible && it.input.checked) { it.input.checked = false; delete answers[it.q.key]; }
      });
      var resultKey = decidedResult(tool, answers);
      // Questions still unanswered once the result is settled can't change it: fold them away.
      tool.questions.forEach(function (q) { groups[q.key].hidden = resultKey !== null && answers[q.key] === undefined; });
      if (resultKey === null) { result.hidden = true; result.innerHTML = ''; lastResult = null; return; }
      result.hidden = false;
      if (resultKey === lastResult) return;
      lastResult = resultKey;
      var r = tool.results[resultKey];
      if (r.productId) toolState[r.productId] = tool.id + ':' + resultKey;
      track('tool_complete', { tool_id: tool.id, result: resultKey });
      result.innerHTML = '';
      var h = document.createElement('strong');
      h.textContent = r.title;
      var p = document.createElement('p');
      p.textContent = r.text;
      result.appendChild(h);
      result.appendChild(p);
      if (r.productId && document.getElementById('buy-' + r.productId)) {
        var a = document.createElement('a');
        a.href = '#buy-' + r.productId;
        a.textContent = 'Where to buy';
        result.appendChild(a);
      }
      var reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'picker-reset';
      reset.textContent = 'Start over';
      reset.addEventListener('click', function () {
        answers = {};
        lastResult = null;
        inputs.forEach(function (it) { it.input.checked = false; });
        update();
        inputs[0].input.focus();
      });
      result.appendChild(reset);
    }
    update();
  }

  // Sidebar "On this page": mark the section being read.
  function spyToc() {
    var links = document.querySelectorAll('.post-rail .toc a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var byId = {};
    Array.prototype.forEach.call(links, function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var heads = Object.keys(byId).map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        Array.prototype.forEach.call(links, function (a) { a.removeAttribute('aria-current'); });
        byId[e.target.id].setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '0px 0px -70% 0px' });
    heads.forEach(function (h) { observer.observe(h); });
  }

  // Country picker (<details class="region">): close it on a click outside or Escape.
  document.addEventListener('click', function (event) {
    Array.prototype.forEach.call(document.querySelectorAll('details.region[open]'), function (d) {
      if (!d.contains(event.target)) d.removeAttribute('open');
    });
  });
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    Array.prototype.forEach.call(document.querySelectorAll('details.region[open]'), function (d) {
      d.removeAttribute('open');
      var s = d.querySelector('summary');
      if (s) s.focus();
    });
  });

  document.addEventListener('DOMContentLoaded', function () {
    Array.prototype.forEach.call(document.querySelectorAll('.picker[data-tool]'), mountPicker);
    spyToc();
    scrollDepth();
  });
})();
