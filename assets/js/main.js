// Small-screen navbar toggle, and the "Hi," easter egg from mhouge.dk:
// hovering (or focusing) it switches the highlight to a random colour.
(function () {
  var toggler = document.querySelector(".navbar-toggler");
  var links = document.getElementById("navbar-links");
  if (toggler && links) {
    toggler.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggler.classList.toggle("collapsed", !open);
      toggler.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  // Exam table on the scioly page: search box filters rows, headers sort.
  var table = document.getElementById("exam-table");
  if (table) {
    var tbody = table.tBodies[0];
    var empty = tbody.querySelector(".no-results");
    var rows = Array.prototype.filter.call(tbody.rows, function (r) { return r !== empty; });
    var search = document.getElementById("exam-search");

    var cellText = function (row, i) {
      var t = row.cells[i].textContent.trim();
      return t === "—" ? "" : t;
    };
    var dateKey = function (t) {
      var m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
      if (!m) return NaN;
      var y = +m[3];
      if (y < 100) y += 2000;
      return y * 10000 + +m[1] * 100 + +m[2];
    };

    var filter = function () {
      var q = search.value.trim().toLowerCase();
      var shown = 0;
      rows.forEach(function (r) {
        var hit = !q || r.textContent.toLowerCase().indexOf(q) !== -1;
        r.hidden = !hit;
        if (hit) shown++;
      });
      empty.hidden = shown !== 0;
    };
    search.addEventListener("input", filter);

    var headers = table.tHead.rows[0].cells;
    Array.prototype.forEach.call(headers, function (th, i) {
      th.querySelector("button").addEventListener("click", function () {
        var dir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
        Array.prototype.forEach.call(headers, function (h) { h.removeAttribute("aria-sort"); });
        th.setAttribute("aria-sort", dir);
        var type = th.getAttribute("data-type");
        var sign = dir === "ascending" ? 1 : -1;
        rows.sort(function (a, b) {
          var x = cellText(a, i), y = cellText(b, i);
          if (!x && !y) return 0;
          if (!x) return 1;          // blanks always last
          if (!y) return -1;
          if (type === "number") return sign * ((parseFloat(x) || 0) - (parseFloat(y) || 0));
          if (type === "date") {
            var dx = dateKey(x), dy = dateKey(y);
            if (!isNaN(dx) && !isNaN(dy)) return sign * (dx - dy);
          }
          return sign * x.localeCompare(y, undefined, { numeric: true, sensitivity: "base" });
        });
        rows.forEach(function (r) { tbody.insertBefore(r, empty); });
      });
    });
  }

  // Email is stored reversed in the HTML so scrapers don't find it; rebuilt here.
  Array.prototype.forEach.call(document.querySelectorAll("[data-e]"), function (el) {
    var e = el.getAttribute("data-e").split("").reverse().join("");
    el.href = "mailto:" + e;
    if (el.hasAttribute("data-show")) el.textContent = e;
  });

  var hi = document.querySelector(".hero-title .hi");
  if (hi) {
    var shuffle = function () {
      var hue = Math.floor(Math.random() * (360 - 70) + 70);
      document.documentElement.style.setProperty("--highlight", "hsl(" + hue + ", 80%, 50%)");
    };
    hi.addEventListener("mouseenter", shuffle);
    hi.addEventListener("focus", shuffle);
  }
})();
