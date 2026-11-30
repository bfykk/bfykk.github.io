/* 冷月技术网 · 留言板：匿名提交，数据走 Cloudflare Worker + KV */
(function () {
  var API = 'https://ps.lyjsw.dpdns.org/api/msg';
  var form = document.getElementById('gbForm');
  var nameEl = document.getElementById('gbName');
  var textEl = document.getElementById('gbText');
  var leftEl = document.getElementById('gbLeft');
  var sendEl = document.getElementById('gbSend');
  var msgEl = document.getElementById('gbMsg');
  var listEl = document.getElementById('gbList');
  var adminEl = document.getElementById('gbAdmin');
  if (!form || !listEl) return;

  var adminMode = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function say(t, bad) {
    msgEl.textContent = t;
    msgEl.className = 'gb-msg' + (bad ? ' bad' : ' ok');
  }

  function when(ts) {
    var d = new Date(ts), now = Date.now(), diff = Math.floor((now - ts) / 1000);
    if (diff < 60) return '刚刚';
    if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前';
    if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前';
    if (diff < 86400 * 3) return Math.floor(diff / 86400) + ' 天前';
    function p(n) { return n < 10 ? '0' + n : String(n); }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function render(items) {
    if (!items || !items.length) {
      listEl.innerHTML = '<div class="gb-empty">还没有人留言，来做第一个。</div>';
      return;
    }
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      var del = adminMode ? '<button class="gb-del" type="button" data-id="' + esc(it.id || '') + '">删除</button>' : '';
      html += '<div class="gb-item">' +
        '<div class="gb-meta"><b class="gb-name">' + esc(it.name || '匿名访客') + '</b>' +
        '<span class="gb-time">' + esc(when(it.ts || 0)) + '</span>' + del + '</div>' +
        '<p class="gb-text">' + esc(it.text || '').replace(/\n/g, '<br>') + '</p>' +
        '</div>';
    }
    listEl.innerHTML = html;
  }

  function load() {
    listEl.innerHTML = '<div class="gb-empty">正在加载…</div>';
    fetch(API, { cache: 'no-store' })
      .then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (x) {
        if (x.s === 200 && x.d && x.d.items) { render(x.d.items); return; }
        if (x.s === 401 || x.s === 503 || x.s === 404) {
          listEl.innerHTML = '<div class="gb-empty">留言板后端还没接通：把新版 Worker 部署上去，这里就会自动好。</div>';
          say('留言板后端未启用', true);
          return;
        }
        listEl.innerHTML = '<div class="gb-empty">' +
          (x.d && x.d.error ? esc(x.d.error) : '留言板暂时读不出来') + '</div>';
      })
      .catch(function () {
        listEl.innerHTML = '<div class="gb-empty">留言板暂时连不上，稍后再刷新。</div>';
      });
  }

  textEl.addEventListener('input', function () {
    leftEl.textContent = 500 - textEl.value.length;
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = textEl.value.trim();
    if (text.length < 2) { say('写两个字再发吧', true); return; }
    sendEl.disabled = true;
    say('正在提交…', false);
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: nameEl.value.trim(), text: text })
    })
      .then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (x) {
        sendEl.disabled = false;
        if (x.s === 200 && x.d && x.d.ok) {
          textEl.value = '';
          leftEl.textContent = '500';
          say('发好了，谢谢留言。', false);
          load();
        } else {
          say((x.d && x.d.error) || '提交失败，稍后再试', true);
        }
      })
      .catch(function () {
        sendEl.disabled = false;
        say('连不上服务器，稍后再试', true);
      });
  });

  adminEl.addEventListener('click', function () {
    if (adminMode) { adminMode = false; adminEl.classList.remove('on'); load(); return; }
    var pw = window.prompt('输入后台密码（只在本页用一次，不保存）');
    if (!pw) return;
    window.__gbPass = pw;
    adminMode = true;
    adminEl.classList.add('on');
    load();
  });

  listEl.addEventListener('click', function (e) {
    var btn = e.target.closest('.gb-del');
    if (!btn) return;
    var id = btn.getAttribute('data-id');
    if (!id) return;
    if (!window.confirm('删掉这条留言？删了找不回来。')) return;
    var pw = window.__gbPass || '';
    fetch(API + '?id=' + encodeURIComponent(id), { method: 'DELETE', headers: { 'x-pass': pw } })
      .then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); })
      .then(function (x) {
        if (x.s === 200) { load(); } else { alert((x.d && x.d.error) || '删除失败'); }
      })
      .catch(function () { alert('删除失败，网络问题'); });
  });

  load();
})();
