(function () {
  "use strict";
  var S = window.SITE, UI = window.SITE_UI;
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* до и после */
  all(".ba").forEach(function (box) {
    var inp = box.querySelector("input");
    function move() { box.style.setProperty("--x", "calc(30px + (100% - 60px) * " + inp.value / 100 + ")"); }
    inp.addEventListener("input", move); move();
  });

  /* квартиры: карточка с миниатюрами и окно с подробностями */
  var reelBox = document.querySelector(".reel"), flat = document.getElementById("flat"), W = S.works, cur = 0, shot = 0;
  function pic(p, small) { return "img/" + p[0] + (small ? "-s" : "") + ".jpg"; }
  function thumbs(w, on) {
    return w.photos.map(function (p, k) { return '<button type="button" data-shot="' + k + '" aria-label="' + p[1] + '"' + (k === on ? ' aria-current="true"' : "") + '><img src="' + pic(p, true) + '" alt="" loading="lazy"></button>'; }).join("");
  }
  reelBox.innerHTML = W.map(function (w, k) {
    var p = w.photos[0];
    return '<figure data-flat="' + k + '"><div class="flat__p"><button type="button" class="flat__b" data-more aria-label="Подробнее: ' + w.name + '"><img src="' + pic(p) + '" alt="' + p[1] + ', пример" style="object-position:' + p[2] + '% 50%" loading="lazy"><span class="tag">Пример</span></button><div class="flat__t">' + thumbs(w, 0) + '</div></div>' +
      '<figcaption><b>' + w.name + '</b><span>' + w.area + '</span><small>' + w.price + " за работы, " + w.term + '</small><button type="button" data-more>Смотреть подробнее</button></figcaption></figure>';
  }).join("");
  document.querySelector(".count span").textContent = W.length;
  function current(box, k) { all("[data-shot]", box).forEach(function (b) { if (+b.dataset.shot === k) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); }
  function show(k) {
    var w = W[cur], p = w.photos[shot = (k + w.photos.length) % w.photos.length], i = flat.querySelector(".flat__big img");
    i.src = pic(p); i.alt = p[1] + ", пример"; flat.querySelector(".flat__big .tag").textContent = p[1] + ", пример";
    current(flat, shot);
  }
  reelBox.addEventListener("click", function (e) {
    var f = e.target.closest("[data-flat]"), t = e.target.closest("[data-shot]");
    if (!f) return;
    var w = W[+f.dataset.flat];
    if (t) {
      var k = +t.dataset.shot, i = f.querySelector(".flat__b img");
      i.src = pic(w.photos[k]); i.alt = w.photos[k][1] + ", пример"; i.style.objectPosition = w.photos[k][2] + "% 50%"; f.dataset.at = k; current(f, k);
    } else if (e.target.closest("[data-more]")) {
      cur = +f.dataset.flat;
      flat.querySelector("h2").textContent = w.name; flat.querySelector(".flat__t").innerHTML = thumbs(w, 0);
      ["area", "kind", "term", "price", "was", "done"].forEach(function (x) { flat.querySelector("[data-w=" + x + "]").textContent = w[x]; });
      show(+f.dataset.at || 0); flat.showModal(); flat.scrollTop = 0;
    }
  });
  flat.addEventListener("click", function (e) {
    var t = e.target.closest("[data-shot]"), d = e.target.closest("[data-turn]");
    if (t) show(+t.dataset.shot); else if (d) show(shot + +d.dataset.turn);
    else if (e.target === flat || e.target.closest(".modal__x, [data-quiz]")) flat.close();
  });
  flat.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") show(shot + 1); if (e.key === "ArrowLeft") show(shot - 1); });

  /* телефоны с отчётами: стрелки меняют передний */
  var ph = all(".phone"), front = 0;
  all("[data-phone-go]").forEach(function (b) {
    b.addEventListener("click", function () {
      front = (front + +b.dataset.phoneGo + ph.length) % ph.length;
      ph.forEach(function (x, k) { var n = (k - front + ph.length) % ph.length; x.classList.toggle("phone--b1", n === 1); x.classList.toggle("phone--b2", n === 2); });
    });
  });

  /* лента квартир: стрелки, счётчик, круг без конца (после последнего снова первый) */
  var reel = document.querySelector(".reel"), num = document.querySelector(".count b"), N = reel.children.length;
  var own = Array.prototype.slice.call(reel.children);
  for (var copy = Math.ceil(8 / N) - 1; copy > 0; copy--) own.forEach(function (f) { var c = f.cloneNode(true); c.setAttribute("aria-hidden", "true"); all("button", c).forEach(function (b) { b.tabIndex = -1; }); reel.appendChild(c); });
  function step() { return reel.children[1].offsetLeft - reel.children[0].offsetLeft; }
  function at() { return Math.round(reel.scrollLeft / step()); }
  reel.addEventListener("scroll", function () { num.textContent = at() % N + 1; }, { passive: true });
  all("[data-go]").forEach(function (b) {
    b.addEventListener("click", function () {
      var d = +b.dataset.go, k = at();
      if (d > 0 && k >= N) { k -= N; reel.scrollTo({ left: k * step(), behavior: "instant" }); }
      if (d < 0 && k < 1) { k += N; reel.scrollTo({ left: k * step(), behavior: "instant" }); }
      reel.scrollTo({ left: (k + d) * step() });
    });
  });

  /* вкладки пакетов */
  var tabs = all("[role=tab]");
  function pick(t, focus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { pick(t); });
    t.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });

  /* короткие формы: <div data-form="Название" data-button="Текст" data-to="Вопрос про мессенджер"> */
  var n = 0, leadDone = false;
  all("[data-form]").forEach(function (box) {
    var id = "f" + (++n), to = box.dataset.to, label = box.dataset.button;
    var f = document.createElement("form");
    f.className = "lead"; f.noValidate = true;
    f.innerHTML =
      (to ? '<fieldset class="to"><legend>' + to + "</legend>" + ["MAX", "WhatsApp", "Telegram"].map(function (x, k) {
        return '<label><input type="radio" name="to" value="' + x + '"' + (k ? "" : " checked") + "><span>" + x + "</span></label>";
      }).join("") + "</fieldset>" : "") +
      '<label>Телефон<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" aria-describedby="' + id + '"></label>' +
      '<p class="lead__err" id="' + id + '" role="alert"></p>' +
      '<label class="lead__ok"><input type="checkbox" name="ok"><span>Согласен на <a href="politika.html" target="_blank">обработку персональных данных</a></span></label>' +
      '<button class="btn" type="submit"></button>';
    var btn = f.querySelector("button"), err = f.querySelector(".lead__err"), el = f.elements;
    btn.textContent = label;
    UI.mask(el.phone);
    function done(title, text) {
      f.innerHTML = '<div class="sent" role="status"><h3></h3><p></p></div>';
      f.querySelector("h3").textContent = title; f.querySelector("p").textContent = text;
    }
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (el.phone.value.replace(/\D/g, "").length !== 11) { err.textContent = "Введите номер полностью, 11 цифр"; el.phone.focus(); return; }
      if (!el.ok.checked) { err.textContent = "Поставьте галочку согласия, без неё мы не можем взять номер"; el.ok.focus(); return; }
      err.textContent = "";
      if (!S.leadUrl) { leadDone = true; done("Форма работает, заявка пока не отправлена", "Это тестовый режим: приём заявок ещё не подключён"); return; }
      var data = new FormData();
      data.append("form", box.dataset.form); data.append("phone", el.phone.value);
      if (to) data.append("messenger", el.to.value);
      btn.disabled = true; btn.textContent = "Отправляем";
      fetch(S.leadUrl, { method: "POST", body: data })
        .then(function (r) { if (!r.ok) throw new Error(r.status); leadDone = true; done("Заявка принята", "Скоро перезвоним"); })
        .catch(function () { btn.disabled = false; btn.textContent = label; err.textContent = "Заявка не отправилась. Попробуйте ещё раз или позвоните: " + S.phone; });
    });
    box.appendChild(f);
  });

  /* окно с подборкой: по кнопке и один раз при уходе */
  var pop = document.getElementById("pop"), KEY = "podborka", shown = false;
  try { shown = !!sessionStorage.getItem(KEY); } catch (e) {}
  function mark() { shown = true; try { sessionStorage.setItem(KEY, "1"); } catch (e) {} }
  function openPop() { if (!document.querySelector("dialog[open]")) { mark(); pop.showModal(); } }
  function leave() {
    var a = document.activeElement;
    if (shown || leadDone || UI.sent() || (a && a.matches("input:not([type=range])"))) return;
    openPop();
  }
  all("[data-pop]").forEach(function (b) { b.addEventListener("click", openPop); });
  pop.querySelector(".modal__x").addEventListener("click", function () { pop.close(); });
  pop.addEventListener("click", function (e) { if (e.target === pop) pop.close(); });

  var born = Date.now();
  if (window.matchMedia("(hover: hover)").matches) {
    /* компьютер: курсор ушёл вверх, к вкладкам */
    document.documentElement.addEventListener("mouseleave", function (e) {
      if (e.clientY <= 0 && Date.now() - born > 8000) leave();
    });
  } else {
    /* телефон: пробыл минуту, дочитал ниже середины и долго листает обратно вверх */
    var y = window.scrollY, deep = false, up = 0;
    window.addEventListener("scroll", function () {
      var now = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
      if (now > max * .55) deep = true;
      up = now < y ? up + y - now : 0; y = now;
      if (deep && up > 900 && Date.now() - born > 60000) leave();
    }, { passive: true });
  }
})();
