/* 首页访客条：显示当前访问 IP + 访客计数（基数 10 万，每次访问 +1） */
(function () {
  var BASE = 100000;
  var ipEl = document.getElementById('visitIp');
  var numEl = document.getElementById('visitNum');
  if (!ipEl && !numEl) return;

  function fmt(n) {
    return Number(n).toLocaleString('en-US');
  }

  function saveNum(n) {
    try { localStorage.setItem('ly-visit-n', String(n)); } catch (e) {}
    if (numEl) numEl.textContent = fmt(BASE + n);
  }

  try {
    var c = localStorage.getItem('ly-visit-n');
    if (c !== null && numEl) numEl.textContent = fmt(BASE + parseInt(c, 10));
  } catch (e) {}

  /* ---- IP ---- */
  if (ipEl) {
    fetch('https://ipwho.is/', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ip) ipEl.textContent = d.ip;
        else throw new Error('no ip');
      })
      .catch(function () {
        return fetch('https://api.ip.sb/geoip', { cache: 'no-store' })
          .then(function (r) { return r.json(); })
          .then(function (d) { ipEl.textContent = (d && d.ip) ? d.ip : '读取失败'; })
          .catch(function () { ipEl.textContent = '读取失败'; });
      });
  }

  /* ---- 计数 ---- */
  var NS = 'lyjsw', KEY = 'visits';

  function readOnly() {
    fetch('https://abacus.jasoncameron.dev/get/' + NS + '/' + KEY, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && typeof d.value === 'number') saveNum(d.value); })
      .catch(function () {});
  }

  var hit = false;
  try { hit = sessionStorage.getItem('ly-visit-hit') === '1'; } catch (e) {}
  if (hit) { readOnly(); return; }
  try { sessionStorage.setItem('ly-visit-hit', '1'); } catch (e) {}

  fetch('https://abacus.jasoncameron.dev/hit/' + NS + '/' + KEY, { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && typeof d.value === 'number') saveNum(d.value);
      else throw new Error('bad');
    })
    .catch(function () { readOnly(); });
})();
