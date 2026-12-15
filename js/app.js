/* =========================================================
   RingTail — ortak JavaScript
   Header, footer, mobil alt bar, giriş/üye ol penceresi,
   ülke listesi, fiyat hesabı, gönderi kaydı ve takip verisi.
   Veriler tarayıcıda (localStorage) tutulur; sunucu yoktur.
   ========================================================= */
const RT = (() => {

  /* ---------- Ülkeler (ülke, büyük şehir, bölge) ---------- */
  const COUNTRIES = [
    ["ABD","New York","AM"],["Almanya","Berlin","AB"],["Arjantin","Buenos Aires","AM"],["Avustralya","Sidney","OK"],
    ["Avusturya","Viyana","AB"],["Azerbaycan","Bakü","OD"],["Belçika","Brüksel","AB"],["Birleşik Arap Emirlikleri","Dubai","OD"],
    ["Birleşik Krallık","Londra","AB"],["Brezilya","São Paulo","AM"],["Bulgaristan","Sofya","AB"],["Çekya","Prag","AB"],
    ["Çin","Şanghay","AS"],["Danimarka","Kopenhag","AB"],["Endonezya","Cakarta","AS"],["Finlandiya","Helsinki","AB"],
    ["Fransa","Paris","AB"],["Güney Afrika","Johannesburg","AF"],["Güney Kore","Seul","AS"],["Gürcistan","Tiflis","OD"],
    ["Hindistan","Mumbai","AS"],["Hırvatistan","Zagreb","AB"],["Hollanda","Amsterdam","AB"],["İrlanda","Dublin","AB"],
    ["İspanya","Madrid","AB"],["İsveç","Stockholm","AB"],["İsviçre","Zürih","AB"],["İtalya","Milano","AB"],
    ["Japonya","Tokyo","AS"],["Kanada","Toronto","AM"],["Katar","Doha","OD"],["Kazakistan","Almatı","OD"],
    ["Kuveyt","Kuveyt","OD"],["Macaristan","Budapeşte","AB"],["Malezya","Kuala Lumpur","AS"],["Meksika","Mexico City","AM"],
    ["Mısır","Kahire","AF"],["Norveç","Oslo","AB"],["Özbekistan","Taşkent","OD"],["Polonya","Varşova","AB"],
    ["Portekiz","Lizbon","AB"],["Romanya","Bükreş","AB"],["Rusya","Moskova","AB"],["Sırbistan","Belgrad","AB"],
    ["Singapur","Singapur","AS"],["Suudi Arabistan","Riyad","OD"],["Türkiye","İstanbul","TR"],["Ukrayna","Kiev","AB"],
    ["Yeni Zelanda","Auckland","OK"],["Yunanistan","Atina","AB"]
  ];
  const country = name => COUNTRIES.find(c => c[0] === name);
  const countryOptions = (selected, placeholder) =>
    (placeholder ? `<option value="">${placeholder}</option>` : "") +
    COUNTRIES.map(([n]) => `<option${n === selected ? " selected" : ""}>${n}</option>`).join("");

  /* ---------- Fiyat ve süre hesabı ---------- */
  const ZONE = { TR: { base: 90, kg: 12, days: [2, 1, 1] }, AB: { base: 420, kg: 55, days: [6, 3, 1] },
                 OD: { base: 380, kg: 50, days: [6, 3, 2] }, AF: { base: 560, kg: 80, days: [9, 5, 3] },
                 AS: { base: 620, kg: 85, days: [10, 5, 3] }, AM: { base: 680, kg: 95, days: [10, 5, 3] },
                 OK: { base: 760, kg: 110, days: [12, 6, 4] } };
  const ORDER = ["TR", "OD", "AB", "AF", "AS", "AM", "OK"];
  const TYPE_K = { Zarf: 0.6, Paket: 1, Koli: 1.15 };
  const SERVICES = [
    { id: "ekonomi", name: "Ekonomi", k: 0.72, note: "Şubeden teslim", feats: ["Takip numarası", "Şubeden teslim", "Temel sigorta"] },
    { id: "standart", name: "Standart", k: 1, note: "Adrese teslim", feats: ["Takip numarası", "Adrese teslim", "SMS ile bildirim"] },
    { id: "ekspres", name: "Ekspres", k: 1.6, note: "Öncelikli taşıma", feats: ["Öncelikli taşıma", "Adrese teslim", "Genişletilmiş sigorta"] }
  ];
  function zoneOf(from, to) {
    const a = (country(from) || [, , "AB"])[2], b = (country(to) || [, , "AB"])[2];
    if (a === "TR" && b === "TR") return "TR";
    return ORDER.indexOf(a) > ORDER.indexOf(b) ? a : b;
  }
  function quote(from, to, type, kg) {
    const z = ZONE[zoneOf(from, to)];
    const w = Math.max(0.1, Number(kg) || 0);
    const std = (z.base + z.kg * w) * (TYPE_K[type] || 1);
    return SERVICES.map((s, i) => {
      const d = z.days[i];
      return { ...s, price: Math.round(std * s.k / 5) * 5, days: d === 1 ? "1 iş günü" : `${Math.max(1, d - 1)}–${d} iş günü`, maxDays: d };
    });
  }
  const tl = n => "₺" + Number(n).toLocaleString("tr-TR");

  /* ---------- Güvenli depolama ---------- */
  const store = {
    get(k, def) { try { const v = localStorage.getItem(k) ?? sessionStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } },
    set(k, v, session) { try { (session ? sessionStorage : localStorage).setItem(k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch {} }
  };
  const user = () => store.get("rt_user", null);
  const shipments = () => store.get("rt_shipments", []);
  function saveShipment(s) { const all = shipments(); all.unshift(s); store.set("rt_shipments", all); }
  function newTrackingNo() {
    let n; do { n = String(Math.floor(1e9 + Math.random() * 9e9)); } while (shipments().some(s => s.no === n));
    return n;
  }

  /* ---------- Takip verisi ---------- */
  const STEPS = ["Alındı", "Yolda", "Gümrükte", "Dağıtımda", "Teslim edildi"];
  const ORIGINS = ["İstanbul", "Ankara", "İzmir", "Bursa", "Antalya", "Kocaeli", "Gaziantep", "Konya"];
  const HUBS = ["Sofya Aktarma Merkezi", "Frankfurt Aktarma Merkezi", "Viyana Aktarma Merkezi", "Leipzig Hava Kargo Merkezi", "Dubai Lojistik Merkezi"];
  function rng(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } let s = h >>> 0;
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /* Kayıtlı bir gönderiyse gerçek bilgileri, değilse numaraya göre tutarlı örnek veriyi döndürür */
  function track(no) {
    const own = shipments().find(s => s.no === no);
    const r = rng(no), pick = a => a[Math.floor(r() * a.length)], between = (a, b) => a + Math.floor(r() * (b - a + 1));
    const now = new Date();
    let fromCity, fromCountry, toCity, toCountry, step, created, pkg, service;
    if (own) {
      fromCity = own.sender.city || "İstanbul"; fromCountry = own.sender.country;
      toCity = own.receiver.city || (country(own.receiver.country) || [, ""])[1]; toCountry = own.receiver.country;
      created = new Date(own.created); pkg = `${own.pkg.type} · ${String(own.pkg.kg).replace(".", ",")} kg`; service = own.service;
      const hours = (now - created) / 36e5; step = hours < 24 ? 0 : hours < 48 ? 1 : hours < 72 ? 2 : hours < 96 ? 3 : 4;
    } else {
      const d = pick(COUNTRIES.filter(c => c[0] !== "Türkiye"));
      fromCity = pick(ORIGINS); fromCountry = "Türkiye"; toCity = d[1]; toCountry = d[0];
      step = between(0, 4); created = new Date(now); created.setDate(now.getDate() - between(step + 1, step + 3)); created.setHours(between(8, 18), between(0, 59), 0, 0);
      const type = pick(["Zarf", "Paket", "Koli"]); const kg = type === "Zarf" ? between(1, 9) / 10 : between(5, 250) / 10;
      pkg = `${type} · ${kg.toLocaleString("tr-TR")} kg`; service = pick(["Ekonomi", "Standart", "Ekspres"]);
    }
    const times = [created];
    for (let i = 1; i <= step; i++) { const t = new Date(times[i - 1]); t.setHours(t.getHours() + between(10, 26), between(0, 59)); if (t > now) t.setTime(now - between(20, 180) * 6e4); times.push(t); }
    const eta = new Date(times[times.length - 1]); eta.setDate(eta.getDate() + (step === 4 ? 0 : between(1, 6 - step)));
    const places = [`${fromCity} Şubesi`, pick(HUBS), `${toCity} Gümrük Deposu`, `${toCity} Dağıtım Şubesi`, `${toCity} · Alıcı adresi`];
    const texts = [own ? "Gönderi kaydı oluşturuldu, şubeye teslim bekleniyor" : "Gönderi şubeden teslim alındı", "Gönderi aktarma merkezine ulaştı", "Gönderi gümrük işlemlerinde", "Gönderi dağıtıma çıktı", "Gönderi alıcıya teslim edildi"];
    return { no, own: !!own, step, status: STEPS[step], from: `${fromCity}, ${fromCountry}`, to: `${toCity}, ${toCountry}`,
      eta, times, location: step === 4 ? "Alıcıya teslim edildi" : places[step], pkg, service,
      history: times.map((t, i) => ({ time: t, text: texts[i], place: places[i] })).reverse() };
  }
  const badgeClass = s => ({ "Alındı": "b-alindi", "Yolda": "b-yolda", "Gümrükte": "b-gumrukte", "Dağıtımda": "b-dagitimda", "Teslim edildi": "b-teslim" })[s];
  const fmtDate = d => new Date(d).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
  const fmtShort = d => { d = new Date(d); return d.toLocaleDateString("tr-TR") + " · " + d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }); };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /* ---------- Simgeler (Phosphor) ---------- */
  const I = {
    home: '<path d="M222.14,105.85l-80-80a20,20,0,0,0-28.28,0l-80,80A19.86,19.86,0,0,0,28,120v96a12,12,0,0,0,12,12h64a12,12,0,0,0,12-12V164h24v52a12,12,0,0,0,12,12h64a12,12,0,0,0,12-12V120A19.86,19.86,0,0,0,222.14,105.85ZM204,204H164V152a12,12,0,0,0-12-12H104a12,12,0,0,0-12,12v52H52V121.65l76-76,76,76Z"/>',
    pin: '<path d="M128,60a44,44,0,1,0,44,44A44.05,44.05,0,0,0,128,60Zm0,64a20,20,0,1,1,20-20A20,20,0,0,1,128,124Zm0-112a92.1,92.1,0,0,0-92,92c0,77.36,81.64,135.4,85.12,137.83a12,12,0,0,0,13.76,0,259,259,0,0,0,42.18-39C205.15,170.57,220,136.37,220,104A92.1,92.1,0,0,0,128,12Zm31.3,174.71A249.35,249.35,0,0,1,128,216.89a249.35,249.35,0,0,1-31.3-30.18C80,167.37,60,137.31,60,104a68,68,0,0,1,136,0C196,137.31,176,167.37,159.3,186.71Z"/>',
    box: '<path d="M225.6,62.64l-88-48.17a19.91,19.91,0,0,0-19.2,0l-88,48.17A20,20,0,0,0,20,80.19v95.62a20,20,0,0,0,10.4,17.55l88,48.17a19.89,19.89,0,0,0,19.2,0l88-48.17A20,20,0,0,0,236,175.81V80.19A20,20,0,0,0,225.6,62.64ZM128,36.57,200,76,178.57,87.73l-72-39.42Zm0,78.83L56,76,81.56,62l72,39.41ZM44,96.79l72,39.4v76.67L44,173.44Zm96,116.07V136.19l24-13.13V152a12,12,0,0,0,24,0V109.92l24-13.13v76.65Z"/>',
    headset: '<path d="M204.73,51.85A108.07,108.07,0,0,0,20,128v56a28,28,0,0,0,28,28H64a28,28,0,0,0,28-28V144a28,28,0,0,0-28-28H44.84A84.05,84.05,0,0,1,128,44h.64a83.7,83.7,0,0,1,82.52,72H192a28,28,0,0,0-28,28v40a28,28,0,0,0,28,28h19.6A20,20,0,0,1,192,228H136a12,12,0,0,0,0,24h56a44.05,44.05,0,0,0,44-44V128A107.34,107.34,0,0,0,204.73,51.85ZM64,140a4,4,0,0,1,4,4v40a4,4,0,0,1-4,4H48a4,4,0,0,1-4-4V140Zm124,44V144a4,4,0,0,1,4-4h20v48H192A4,4,0,0,1,188,184Z"/>',
    search: '<path d="M232.49,215.51,185,168a92.12,92.12,0,1,0-17,17l47.53,47.54a12,12,0,0,0,17-17ZM44,112a68,68,0,1,1,68,68A68.07,68.07,0,0,1,44,112Z"/>',
    check: '<path d="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"/>',
    x: '<path d="M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z"/>'
  };
  const icon = (n, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${I[n]}</svg>`;

  /* ---------- Header / Footer / Alt bar ---------- */
  const NAV = [["index", "index.html", "Ana Sayfa", "home"], ["takip", "takip.html", "Kargo Takip", "pin"],
               ["gonderilerim", "gonderilerim.html", "Gönderilerim", "box"], ["destek", "destek.html", "Destek", "headset"]];
  const page = document.body.dataset.page;
  const logo = (src, h) => `<img src="${src}" alt="RingTail" height="${h}" onerror="this.outerHTML='<span class=&quot;brand-text&quot;>RingTail</span>'">`;

  function renderHeader() {
    const el = document.getElementById("site-header"); if (!el) return;
    const u = user();
    const navOrder = [NAV[0], NAV[3], NAV[2], NAV[1]];
    el.className = "site-header";
    el.innerHTML = `<div class="wrap">
      <a class="brand" href="index.html" aria-label="RingTail ana sayfa">${logo("img/logo-koyu.png", 78)}</a>
      <nav class="main-nav" aria-label="Ana menü">${navOrder.map(([k, h, t]) => `<a href="${h}"${k === page ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
      <div class="auth">${u
        ? `<a class="user-chip" href="gonderilerim.html"><span class="av">${esc(initials(u.name))}</span><span>${esc(u.name.split(" ")[0])}</span></a><button class="link-btn" id="logout">Çıkış</button>`
        : `<button class="btn btn-ghost" data-auth="register">Üye Ol</button><button class="btn btn-lime" data-auth="login">Giriş Yap</button>`}</div></div>`;
    const lo = document.getElementById("logout");
    if (lo) lo.onclick = () => { store.del("rt_user"); toast("Çıkış yapıldı"); setTimeout(() => location.href = "index.html", 600); };
  }
  const initials = n => n.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toLocaleUpperCase("tr-TR");

  function renderFooter() {
    const el = document.getElementById("site-footer"); if (!el) return;
    el.className = "site-footer";
    el.innerHTML = `<div class="wrap"><div class="foot-grid">
      <div>${logo("img/logo.png", 104)}<p class="small muted">Türkiye’den dünyanın 50 ülkesine hızlı ve güvenilir gönderim.</p></div>
      <div><h4>Kurumsal</h4><ul><li><a href="#">Hakkımızda</a></li><li><a href="#">Kariyer</a></li><li><a href="index.html#yesil">Sürdürülebilirlik</a></li><li><a href="kutu-3d.html">3D gönderim yolculuğu</a></li></ul></div>
      <div><h4>Hizmetler</h4><ul><li><a href="gonderi-olustur.html">Gönderi oluştur</a></li><li><a href="takip.html">Kargo takip</a></li><li><a href="index.html#teklif">Fiyat teklifi</a></li><li><a href="destek.html">Hizmet noktaları</a></li></ul></div>
      <div><h4>İletişim</h4><ul><li>444 00 40</li><li>destek@ringtail.com</li><li>Nilüfer / Bursa, Türkiye</li><li>Hafta içi 08:00 – 20:00</li></ul></div>
    </div><div class="foot-bottom"><span>© 2026 RingTail Lojistik ve Kargo Hizmetleri A.Ş. Tüm hakları saklıdır.</span>
      <nav aria-label="Yasal"><a href="#">KVKK Aydınlatma Metni</a><a href="#">Çerez Politikası</a><a href="#">Kullanım Koşulları</a></nav></div></div>`;
  }

  function renderTabbar() {
    const idx = Math.max(0, NAV.findIndex(n => n[0] === page));
    const bar = document.createElement("nav");
    bar.className = "tabbar"; bar.setAttribute("aria-label", "Mobil menü");
    bar.style.setProperty("--x", `${12.5 + idx * 25}%`);
    bar.innerHTML = `<div class="ball">${icon(NAV[idx][3], 26)}</div><ul>${NAV.map(([k, h, t, ic]) =>
      `<li><a href="${h}"${k === page ? ' aria-current="page"' : ""} data-i="${NAV.findIndex(n => n[0] === k)}">${icon(ic, 22)}<span>${t}</span></a></li>`).join("")}</ul>`;
    document.body.appendChild(bar);
    bar.querySelectorAll("a").forEach(a => a.addEventListener("click", e => {
      if (a.getAttribute("aria-current")) return;
      e.preventDefault(); const i = +a.dataset.i;
      bar.style.setProperty("--x", `${12.5 + i * 25}%`); bar.querySelector(".ball").innerHTML = icon(NAV[i][3], 26);
      setTimeout(() => location.href = a.href, 380);
    }));
  }

  /* ---------- Toast ---------- */
  function toast(msg) {
    let t = document.querySelector(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2600);
  }

  /* ---------- Giriş / Üye ol penceresi ---------- */
  function renderAuthModal() {
    const m = document.createElement("div");
    m.className = "modal"; m.id = "auth-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-labelledby", "auth-title");
    m.innerHTML = `<div class="modal-box">
      <button class="modal-close" aria-label="Kapat">${icon("x", 30)}</button>
      <h2 id="auth-title">Giriş Yap</h2>
      <p class="modal-sub" id="auth-sub">RingTail hesabınıza giriş yapın.</p>
      <form id="f-login" novalidate>
        <label class="field"><span>E-posta adresi veya telefon numarası</span><input class="input" name="id" autocomplete="username" placeholder="ornek@eposta.com"></label>
        <label class="field"><span>Şifre</span><input class="input" type="password" name="pw" autocomplete="current-password" placeholder="En az 6 karakter"></label>
        <label class="check"><input type="checkbox" name="remember" checked> Beni hatırla</label>
        <p class="err on-light" aria-live="polite"></p>
        <button class="btn btn-lime btn-block">Giriş Yap</button>
        <p class="switch">Hesabınız yok mu? <button type="button" class="link-dark" data-tab="register">Üye olun</button></p>
      </form>
      <form id="f-register" novalidate hidden>
        <div class="row2"><label class="field"><span>Ad</span><input class="input" name="ad" autocomplete="given-name"></label>
        <label class="field"><span>Soyad</span><input class="input" name="soyad" autocomplete="family-name"></label></div>
        <label class="field"><span>E-posta</span><input class="input" type="email" name="email" autocomplete="email" placeholder="ornek@eposta.com"></label>
        <label class="field"><span>Telefon</span><input class="input" type="tel" name="tel" autocomplete="tel" placeholder="05XX XXX XX XX"></label>
        <label class="field"><span>Şifre</span><input class="input" type="password" name="pw" autocomplete="new-password" placeholder="En az 6 karakter"></label>
        <label class="check"><input type="checkbox" name="kvkk"> KVKK Aydınlatma Metni’ni okudum, kabul ediyorum.</label>
        <p class="err on-light" aria-live="polite"></p>
        <button class="btn btn-lime btn-block">Üye Ol</button>
        <p class="switch">Zaten üye misiniz? <button type="button" class="link-dark" data-tab="login">Giriş yapın</button></p>
      </form></div>`;
    document.body.appendChild(m);
    const tabs = m.querySelectorAll("[data-tab]"), fl = m.querySelector("#f-login"), fr = m.querySelector("#f-register");
    const title = m.querySelector("#auth-title"), sub = m.querySelector("#auth-sub");
    const show = t => {
      const login = t !== "register";
      fl.hidden = !login; fr.hidden = login;
      fl.style.display = login ? "" : "none"; fr.style.display = login ? "none" : "";
      title.textContent = login ? "Giriş Yap" : "Üye Ol";
      sub.textContent = login ? "RingTail hesabınıza giriş yapın." : "Birkaç bilgiyle ücretsiz hesabınızı oluşturun.";
      m.querySelectorAll(".err").forEach(x => x.textContent = "");
      const f = login ? fl : fr; setTimeout(() => f.querySelector("input").focus(), 30);
    };
    tabs.forEach(b => b.onclick = () => show(b.dataset.tab));
    const close = () => m.classList.remove("open");
    m.querySelector(".modal-close").onclick = close;
    document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    document.addEventListener("click", e => { const b = e.target.closest("[data-auth]"); if (b) { e.preventDefault(); m.classList.add("open"); show(b.dataset.auth); } });
    const fail = (f, msg, inp) => { f.querySelector(".err").textContent = msg; if (inp) { inp.classList.add("invalid"); inp.focus(); } };
    m.querySelectorAll("input").forEach(i => i.addEventListener("input", () => i.classList.remove("invalid")));
    const done = (u, remember) => { store.del("rt_user"); store.set("rt_user", u, !remember); close(); toast(`Hoş geldiniz, ${u.name.split(" ")[0]}!`); setTimeout(() => location.href = "gonderilerim.html", 700); };
    fl.onsubmit = e => {
      e.preventDefault(); const id = fl.id.value.trim(), pw = fl.pw.value;
      fl.querySelector(".err").textContent = "";
      const isMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id), isTel = /^0?5\d{9}$/.test(id.replace(/\D/g, ""));
      if (!isMail && !isTel) return fail(fl, "Geçerli bir e-posta adresi ya da 05 ile başlayan telefon numarası girin.", fl.id);
      if (pw.length < 6) return fail(fl, "Şifre en az 6 karakter olmalı.", fl.pw);
      const saved = store.get("rt_account", null);
      const name = saved && (saved.email === id || saved.tel === id.replace(/\D/g, "")) ? saved.name : (isMail ? id.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\p{L}/gu, c => c.toLocaleUpperCase("tr-TR")) : "RingTail Üyesi");
      done({ name, email: isMail ? id : (saved && saved.email) || "" }, fl.remember.checked);
    };
    fr.onsubmit = e => {
      e.preventDefault(); fr.querySelector(".err").textContent = "";
      const v = k => fr[k].value.trim();
      if (v("ad").length < 2) return fail(fr, "Adınızı girin.", fr.ad);
      if (v("soyad").length < 2) return fail(fr, "Soyadınızı girin.", fr.soyad);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) return fail(fr, "Geçerli bir e-posta adresi girin.", fr.email);
      if (!/^0?5\d{9}$/.test(v("tel").replace(/\D/g, ""))) return fail(fr, "Telefon numarası 05 ile başlamalı ve 11 haneli olmalı.", fr.tel);
      if (fr.pw.value.length < 6) return fail(fr, "Şifre en az 6 karakter olmalı.", fr.pw);
      if (!fr.kvkk.checked) return fail(fr, "Devam etmek için KVKK metnini onaylayın.");
      const acc = { name: `${v("ad")} ${v("soyad")}`, email: v("email"), tel: v("tel").replace(/\D/g, "") };
      store.set("rt_account", acc);
      done({ name: acc.name, email: acc.email }, true);
    };
  }

  /* ---------- Başlat ---------- */
  document.addEventListener("DOMContentLoaded", () => { renderHeader(); renderFooter(); renderTabbar(); renderAuthModal(); });

  return { COUNTRIES, country, countryOptions, quote, SERVICES, tl, store, user, shipments, saveShipment, newTrackingNo,
           track, STEPS, badgeClass, fmtDate, fmtShort, esc, icon, toast };
})();
