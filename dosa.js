/* 🧰 아빠 도구함 공용 엔진 — 모든 앱 페이지가 먼저 불러온다.
   - 내 기록 창고 주소(각자 시트 사본의 …/exec)는 ?api= 로 받아 이 기기에 저장(dosa_api). 링크마다 ?api= 를 이어 붙인다
     (iOS 홈 화면 앱은 저장소가 따로라 주소에 남겨 둔다).
   - 앱의 「서버 함수」(Apps Script 문법 그대로)를 이 페이지 안에서 돌린다. 저장은 창고의 kv_load/kv_save,
     외부 주소는 fetch_text 로 대신 불러온다 → 창고 코드는 앱이 늘어도 안 바뀐다.
   페이지는 window.DOSA_APP = '앱이름' 을 정하고, 서버 함수 이름은 그 앱의 접두어로 시작해야 부를 수 있다(DOSA_FNS). */
(function(){
  'use strict';
  /* 기본 = 이 기기 안(localStorage 'dosa:<앱>')에 저장. 서버도 설치도 없다.
     선택 = 가족 동기화: 시트 사본 주소(?api=)가 있으면 그 창고에 저장한다. 저장된 주소와 다르면 묻고 바꾼다(남의 링크로 몰래 바뀌지 않게). */
  var KEY = 'dosa_api', RE = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
  // 동기화 주소는 링크(?api=)로 받지 않는다(남의 링크로 저장 위치가 바뀌는 걸 막음). 나중에 동기화를 열 때 설정 화면에서 붙여넣게 할 것
  var q = '';
  function api(){ if (q) return q; try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}

  function localLoad(app){ try { return JSON.parse(localStorage.getItem('dosa:' + app) || '{}'); } catch (e) { return {}; } }
  function localSave(app, d){
    var m = localLoad(app);
    for (var k in d) { if (d[k] === null) delete m[k]; else m[k] = d[k]; }
    try { localStorage.setItem('dosa:' + app, JSON.stringify(m)); } catch (e) { throw new Error('폰 저장 공간이 부족해요'); }
  }
  // 동기화가 없으면 외부 주소는 브라우저가 직접(유튜브 oEmbed 는 CORS 가 없어 noembed 로 바꿔 부른다)
  function directFetch(url, o){
    if (/^https:\/\/www\.youtube\.com\/oembed/.test(url)) url = 'https://noembed.com/embed?url=' + encodeURIComponent(decodeURIComponent(url.split('url=')[1] || ''));
    return fetch(url, { method: (o.method || 'get').toUpperCase(), body: o.payload, headers: o.contentType ? { 'Content-Type': o.contentType } : {}, credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function(r){ return r.text().then(function(t){ return { code: r.status, text: t }; }); });
  }

  function rpc(fn, args, tries){
    tries = tries || 0;
    return fetch(api(), { method: 'POST', redirect: 'follow', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args || [] }) })
      .then(function(r){ if (!r.ok) throw new Error('서버 응답 ' + r.status); return r.json(); })
      .catch(function(e){
        if (fn !== 'kv_save' && tries < 2) return new Promise(function(res){ setTimeout(res, 1200 * (tries + 1)); }).then(function(){ return rpc(fn, args, tries + 1); });
        throw e;
      }).then(function(j){ if (!j.ok) throw new Error(j.err || '오류'); return j.v; });
  }

  /* ── Apps Script 흉내 ── */
  var P = null, dirty = {}, fetched = {}, need = null;   // need: 앱 코드의 try/catch 가 삼켜도 알 수 있게 따로 적어 둔다
  function Need(key, url, o){ this.key = key; this.url = url; this.o = o; }
  window.PropertiesService = { getScriptProperties: function(){ return {
    getProperty: function(k){ return Object.prototype.hasOwnProperty.call(P, k) ? P[k] : null; },
    getProperties: function(){ return Object.assign({}, P); },
    setProperty: function(k, v){ P[k] = String(v); dirty[k] = P[k]; return this; },
    setProperties: function(o){ for (var k in o) { P[k] = String(o[k]); dirty[k] = P[k]; } return this; },
    deleteProperty: function(k){ delete P[k]; dirty[k] = null; return this; }
  }; } };
  window.Utilities = { formatDate: function(d, tz, f){
    var p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).forEach(function(x){ p[x.type] = x.value; });
    return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute).replace('ss', p.second);
  } };
  window.UrlFetchApp = { fetch: function(url, o){
    o = o || {};
    var key = url + '|' + (o.payload || '');
    if (!fetched[key]) { need = need || new Need(key, url, { method: o.method, payload: o.payload, contentType: o.contentType, headers: o.headers }); throw need; }
    var r = fetched[key];
    return { getResponseCode: function(){ return r.code; }, getContentText: function(){ return r.text; } };
  } };
  window.LockService = { getScriptLock: function(){ return { waitLock: function(){}, tryLock: function(){ return true; }, releaseLock: function(){} }; } };

  var queue = Promise.resolve();
  function runLocal(fn, args){
    var app = window.DOSA_APP, pre = (window.DOSA_FNS || app + '_');
    if (typeof window[fn] !== 'function' || fn.indexOf(pre) !== 0 || /_$/.test(fn)) return Promise.reject(new Error('없는 기능: ' + fn));
    var load = P ? Promise.resolve() : api() ? rpc('kv_load', [app]).then(function(m){ P = m || {}; }) : Promise.resolve().then(function(){ P = localLoad(app); });
    return load.then(function attempt(n){
      n = n || 0;
      var snap = Object.assign({}, P), snapD = Object.assign({}, dirty), v, err = null;
      need = null;
      try { v = window[fn].apply(null, args); } catch (e) { err = e; }
      if (need && n < 9) {
        var e = need; need = null;
        P = snap; dirty = snapD;              // 외부 주소가 필요하면 불러온 뒤 처음부터 다시 돌린다
        return (api() ? rpc('fetch_text', [e.url, e.o]) : directFetch(e.url, e.o)).then(function(r){ fetched[e.key] = r; }, function(){ fetched[e.key] = { code: 599, text: '' }; })
          .then(function(){ return attempt(n + 1); });
      }
      if (err) throw err;
      var d = dirty; dirty = {};
      if (!Object.keys(d).length) return v;
      if (!api()) { localSave(app, d); return v; }
      return rpc('kv_save', [app, d]).then(function(){ return v; }, function(err){ Object.assign(dirty, d); throw err; });
    });
  }

  function mk(ok, fail){
    var base = { withSuccessHandler: function(f){ return mk(f, fail); }, withFailureHandler: function(f){ return mk(ok, f); } };
    return new Proxy(base, { get: function(t, name){
      if (name in t) return t[name];
      if (typeof name !== 'string') return undefined;
      return function(){
        var args = Array.prototype.slice.call(arguments);
        queue = queue.then(function(){ return runLocal(name, args); })      // 저장 순서가 꼬이지 않게 한 줄로
          .then(function(v){ if (ok) ok(v); }, function(e){ if (fail) fail(e); else alert(e.message); });
      };
    }});
  }
  window.google = { script: { run: mk(null, null) } };
  /* 기록 백업: 이 기기의 모든 도구 기록을 파일 하나로 내보내고 불러온다(폰 바꿀 때) */
  function backup(){
    var out = { dosa: 1, at: new Date().toISOString(), apps: {} };
    try { Object.keys(localStorage).forEach(function(k){ if (k.indexOf('dosa:') === 0) out.apps[k.slice(5)] = JSON.parse(localStorage.getItem(k)); }); } catch (e) {}
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' }));
    a.download = '아빠도구함-기록-' + out.at.slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove();
  }
  // 불러올 파일 검사: 화면에 그려질 값에 태그(<>)가 있거나 id·yt 가 단순한 글자가 아니면 거부(조작된 파일로 코드가 실행되지 않게)
  function safe(v, key, depth){
    depth = depth || 0;
    if (depth > 12) return false;
    if (typeof v === 'string') {
      if (/[<>]/.test(v)) return false;
      if ((key === 'id' || key === 'yt') && !/^[\w-]{1,40}$/.test(v)) return false;
      if (/^[\[{]/.test(v)) { try { return safe(JSON.parse(v), key, depth + 1); } catch (e) {} }
      return true;
    }
    if (v && typeof v === 'object') return Object.keys(v).every(function(k){ return /^[\w.-]{1,60}$/.test(k) && safe(v[k], k, depth + 1); });
    return v === null || typeof v === 'number' || typeof v === 'boolean';
  }
  function restore(file, done){
    var r = new FileReader();
    r.onload = function(){
      try {
        var j = JSON.parse(r.result);
        if (!j || j.dosa !== 1 || typeof j.apps !== 'object') throw new Error('도구함 기록 파일이 아니에요');
        if (!safe(j.apps)) throw new Error('기록 파일 내용이 이상해서 불러오지 않았어요');
        if (!confirm('지금 이 기기의 기록을 파일 내용으로 바꿀까요?')) return;
        Object.keys(j.apps).forEach(function(app){ if (/^[\w-]{1,30}$/.test(app)) localStorage.setItem('dosa:' + app, JSON.stringify(j.apps[app])); });
        P = null; if (done) done();
      } catch (e) { alert(e.message); }
    };
    r.readAsText(file);
  }
  /* 카톡 등 앱 안 브라우저에선 유튜브(오류 153)·녹음이 막힌다 → 기본 브라우저로 넘긴다(카톡은 자동, 나머지는 버튼) */
  (function(){
    var ua = navigator.userAgent;
    if (!/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|BAND\/|everytimeApp|DaumApps/i.test(ua)) return;
    var url = location.href, kakao = /KAKAOTALK/i.test(ua), line = /Line\//i.test(ua), and = /Android/i.test(ua);
    var can = kakao || line || and;
    function go(){
      if (kakao) location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url);
      else if (line) location.href = url + (url.indexOf('?') < 0 ? '?' : '&') + 'openExternalBrowser=1';
      else location.href = 'intent://' + url.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end';
    }
    if (kakao) setTimeout(go, 300);
    function bar(){
      var d = document.createElement('div');
      d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#1f2733;color:#fff;padding:12px 16px calc(env(safe-area-inset-bottom,0px) + 12px);font:15px/1.45 sans-serif;text-align:center;box-shadow:0 -2px 10px rgba(0,0,0,.25)';
      d.innerHTML = '앱 안 브라우저에서는 영상·녹음이 안 돼요<br>' + (can
        ? '<button style="margin-top:8px;padding:10px 18px;border:0;border-radius:10px;background:#facc15;color:#1f2733;font-weight:700;font-size:16px">' + (and ? '크롬으로' : 'Safari로') + ' 열기</button>'
        : '<b>오른쪽 위(아래) ⋯ 메뉴 → 「다른 브라우저로 열기」</b>');
      var b = d.querySelector('button'); if (b) b.onclick = go;
      document.body.appendChild(d);
    }
    if (document.body) bar(); else document.addEventListener('DOMContentLoaded', bar);
  })();
  window.dosa = { api: api, rpc: rpc, backup: backup, restore: restore, link: function(path){ return path + (api() ? '?api=' + encodeURIComponent(api()) : ''); } };
})();
