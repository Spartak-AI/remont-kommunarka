(function () {
  "use strict";
  var S = window.SITE, Q = S.quiz;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* данные клиента */
  all("[data-fill]").forEach(function (e) { e.textContent = S[e.dataset.fill]; });
  all("[data-phone]").forEach(function (e) {
    e.textContent = S.phone;
    e.href = "tel:" + S.phone.replace(/[^\d+]/g, "");
  });
  if (/[?&]check/.test(location.search)) document.documentElement.classList.add("check");

  /* квиз: один и тот же блок живёт на странице и переезжает в окно по кнопке */
  var quiz = $("#quiz"), home = $("#quizHome"), modal = $("#modal"), slot = $("#quizModal");
  var step = 0, answers = {}, sent = false;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function button(cls, text, fn) {
    var b = el("button", cls, text);
    b.type = "button";
    if (fn) b.addEventListener("click", fn);
    return b;
  }

  function go(n) { step = n; render(true); }

  function options(q) {
    var box = el("div", "opts opts--" + q.type);
    q.options.forEach(function (o) {
      var on = answers[q.id] === o.text;
      var b = button("opt" + (on ? " is-on" : ""), null, function () {
        answers[q.id] = o.text;
        all(".opt", box).forEach(function (x) { x.classList.remove("is-on"); x.setAttribute("aria-pressed", "false"); });
        b.classList.add("is-on"); b.setAttribute("aria-pressed", "true");
        var from = step;
        setTimeout(function () { if (step === from) go(from + 1); }, 260);
      });
      b.setAttribute("aria-pressed", String(on));
      if (o.img) { var i = el("img"); i.src = o.img; i.alt = ""; b.appendChild(i); }
      var t = el("span", "opt__t", o.text);
      if (o.note) t.appendChild(el("small", null, o.note));
      b.appendChild(t);
      box.appendChild(b);
    });
    return box;
  }

  function range(q) {
    if (answers[q.id] == null) answers[q.id] = q.value;
    var box = el("div", "range"), out = el("output", "range__n"), inp = el("input");
    inp.type = "range"; inp.min = q.min; inp.max = q.max; inp.value = answers[q.id];
    inp.setAttribute("aria-label", q.title);
    function show() {
      answers[q.id] = +inp.value;
      var row = $("[data-row=" + q.id + "]", quiz);
      if (row) { row.textContent = value(q); row.parentNode.className = "is-on"; }
      out.textContent = inp.value + (+inp.value === q.max ? "+ " : " ") + q.unit;
      inp.style.setProperty("--p", (inp.value - q.min) / (q.max - q.min) * 100 + "%");
    }
    inp.addEventListener("input", show); show();
    var ends = el("div", "range__ends");
    ends.appendChild(el("span", null, q.min + " " + q.unit));
    ends.appendChild(el("span", null, q.max + " " + q.unit));
    box.appendChild(out); box.appendChild(inp); box.appendChild(ends);
    return box;
  }

  function mask(inp) {
    inp.addEventListener("input", function (e) {
      var d = inp.value.replace(/\D/g, "");
      if (d[0] === "8") d = "7" + d.slice(1);
      if (d && d[0] !== "7") d = "7" + d;
      d = d.slice(0, 11);
      if (e.inputType && e.inputType.indexOf("delete") === 0) return;
      if (!d) { inp.value = ""; return; }
      var r = "+7";
      if (d.length > 1) r += " (" + d.slice(1, 4);
      if (d.length > 4) r += ") " + d.slice(4, 7);
      if (d.length > 7) r += "-" + d.slice(7, 9);
      if (d.length > 9) r += "-" + d.slice(9, 11);
      inp.value = r;
    });
  }

  function form() {
    var f = el("form", "lead"); f.noValidate = true;
    f.innerHTML =
      '<label>Как к вам обращаться<input name="name" autocomplete="name"></label>' +
      '<label>Телефон<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" required aria-describedby="phoneErr"></label>' +
      '<p class="lead__err" id="phoneErr" role="alert"></p>' +
      '<label class="lead__ok"><input type="checkbox" name="ok"><span>Согласен на <a href="politika.html" target="_blank">обработку персональных данных</a></span></label>' +
      '<button class="btn btn--big" type="submit">Получить расчёт и подарок</button>';
    var err = $(".lead__err", f);
    f.elements.name.value = answers.name || "";
    f.elements.phone.value = answers.phone || "";
    mask(f.elements.phone);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var phone = f.elements.phone.value;
      var digits = phone.replace(/\D/g, "").replace(/^8/, "7");
      if (digits.length !== 11) { err.textContent = "Введите номер полностью, 11 цифр"; f.elements.phone.focus(); return; }
      if (!f.elements.ok.checked) { err.textContent = "Поставьте галочку согласия, без неё мы не можем взять номер"; f.elements.ok.focus(); return; }
      err.textContent = "";
      answers.name = f.elements.name.value.trim(); answers.phone = phone;
      if (!S.leadUrl) { sent = "test"; render(true); return; }
      var b = $("button", f); b.disabled = true; b.textContent = "Отправляем";
      fetch(S.leadUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(answers) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); sent = "ok"; render(true); })
        .catch(function () {
          b.disabled = false; b.textContent = "Получить расчёт и подарок";
          err.textContent = "Заявка не отправилась. Попробуйте ещё раз или позвоните: " + S.phone;
        });
    });
    return f;
  }

  /* справа лист сметы: строки заполняются по ходу ответов */
  function value(q) { return answers[q.id] == null ? "" : answers[q.id] + (q.unit ? " " + q.unit : ""); }
  function aside() {
    var a = el("aside", "side"), s = el("div", "calcsheet"), man = el("img", "side__man"), l = el("ul");
    man.src = "img/l-smetchik.webp"; man.alt = "";
    s.appendChild(el("p", "calcsheet__h", "Ваш расчёт"));
    s.appendChild(el("p", "calcsheet__s", "заполняется по вашим ответам"));
    Q.forEach(function (q) {
      if (q.type === "gift") return;
      var li = el("li", value(q) ? "is-on" : ""), b = el("b", null, value(q));
      b.dataset.row = q.id;
      li.appendChild(el("span", null, q.short)); li.appendChild(b); l.appendChild(li);
    });
    s.appendChild(l);
    var g = el("div", "calcsheet__g"), box = el("div");
    g.appendChild(el("p", null, answers.gift ? "Подарок: " + answers.gift : "И подарок на выбор"));
    Q[Q.length - 1].options.forEach(function (o) {
      if (answers.gift && answers.gift !== o.text) return;
      var i = el("img"); i.src = o.img; i.alt = o.text; box.appendChild(i);
    });
    g.appendChild(box); s.appendChild(g);
    var badge = el("p", "badge"); badge.appendChild(el("small", null, "Расчёт подготовит")); badge.appendChild(document.createTextNode("Специалист по сметам"));
    a.appendChild(man); a.appendChild(s); a.appendChild(badge);
    return a;
  }

  function render(moved) {
    quiz.textContent = "";
    var main = el("div", "quiz__main"), last = step >= Q.length, title;

    if (sent) {
      main.classList.add("quiz__done");
      title = el("h3", null, sent === "ok" ? "Заявка принята" : "Квиз работает, заявка пока не отправлена");
      main.appendChild(title);
      main.appendChild(el("p", null, sent === "ok"
        ? "Перезвоним, уточним детали и пришлём расчёт. Подарок закреплён: " + answers.gift
        : "Это тестовый режим: приём заявок ещё не подключён. Вот что получит менеджер:"));
      if (sent === "test") {
        var dl = el("dl");
        Q.forEach(function (q) {
          dl.appendChild(el("dt", null, q.title));
          dl.appendChild(el("dd", null, answers[q.id] + (q.unit ? " " + q.unit : "")));
        });
        main.appendChild(dl);
        main.appendChild(button("back", "Пройти заново", function () { sent = false; answers = {}; go(0); }));
      }
    } else {
      var bar = el("div", "bar");
      bar.appendChild(el("p", null, last ? "Последний шаг" : "Вопрос " + (step + 1) + " из " + Q.length));
      var line = el("div", "bar__l");
      for (var k = 0; k < Q.length; k++) line.appendChild(el("i", k <= step ? "on" : ""));
      bar.appendChild(line); main.appendChild(bar);

      var num = el("span", "quiz__n", ["I", "II", "III", "IV", "V", "VI"][step]); num.setAttribute("aria-hidden", "true"); main.appendChild(num);
      title = el("h3", null, last ? "Куда прислать расчёт?" : Q[step].title);
      main.appendChild(title);
      if (last) main.appendChild(form());
      else main.appendChild(Q[step].type === "range" ? range(Q[step]) : options(Q[step]));

      var nav = el("div", "nav");
      if (step > 0) nav.appendChild(button("back", "Назад", function () { go(step - 1); }));
      if (!last && answers[Q[step].id] != null) nav.appendChild(button("btn", "Дальше", function () { go(step + 1); }));
      if (nav.children.length) main.appendChild(nav);
    }
    var solo = !!sent;
    quiz.appendChild(main);
    if (!solo) quiz.appendChild(aside());
    quiz.classList.toggle("quiz--solo", solo);
    if (moved) {
      title.tabIndex = -1; title.focus({ preventScroll: true });
      var top = quiz.getBoundingClientRect().top;
      if (modal.open) modal.scrollTop = 0;
      else if (top < 0) window.scrollBy(0, top - 90);
    }
  }

  /* окно */
  function open() {
    if (modal.open) return;
    home.style.minHeight = home.offsetHeight + "px";
    slot.appendChild(quiz);
    modal.showModal();
    document.documentElement.classList.add("lock");
  }
  modal.addEventListener("close", function () {
    home.appendChild(quiz); home.style.minHeight = "";
    document.documentElement.classList.remove("lock");
  });
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.close(); });
  $(".modal__x").addEventListener("click", function () { modal.close(); });
  all("[data-quiz]").forEach(function (b) { b.addEventListener("click", open); });

  /* нижняя кнопка на телефоне: прячем, пока видны главная кнопка или квиз */
  var stick = $(".stick"), seen = new Set();
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { seen[e.isIntersecting ? "add" : "delete"](e.target); });
    stick.classList.toggle("is-on", seen.size === 0);
  });
  io.observe($(".hero__cta")); io.observe(home);

  render(false);
  window.SITE_UI = { mask: mask, sent: function () { return !!sent; } };
})();
