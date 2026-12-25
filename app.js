// 讀取 data/content.json，把內容畫到頁面上。
// 內容一律用 textContent 寫入，資料檔裡的文字不會被當成 HTML 執行。
(function () {
  "use strict";

  var YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function setText(id, text) {
    var node = document.getElementById(id);
    if (node) node.textContent = text || "";
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  // 「6:38」或「1:02:03」換成秒數；沒填或格式不對就從頭播。
  function toSeconds(time) {
    if (!/^\d+(:[0-5]?\d){1,2}$/.test(time || "")) return 0;
    return time.split(":").reduce(function (total, part) { return total * 60 + Number(part); }, 0);
  }

  // 影片先顯示成一張可點的卡片，點了才載入 YouTube 播放器，
  // 這樣頁面開得快，訪客沒點之前也不會連到 YouTube。
  function buildPlayer(video) {
    var player = el("div", "player");
    var start = toSeconds(video.startAt);
    var button = el("button", "player-button");
    button.type = "button";
    button.setAttribute("aria-label", "播放：" + video.title);
    button.appendChild(el("span", "play-icon"));
    button.appendChild(el("span", "player-title", video.title));
    button.appendChild(el("span", "player-hint", "點一下在這裡播放"));
    button.addEventListener("click", function () {
      var frame = document.createElement("iframe");
      frame.src =
        "https://www.youtube-nocookie.com/embed/" +
        video.youtubeId +
        "?autoplay=1&rel=0" +
        (start ? "&start=" + start : "");
      frame.title = video.title;
      frame.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      player.replaceChildren(frame);
    });
    player.appendChild(button);
    return player;
  }

  function buildVideo(video, index) {
    var item = el("li", "video-item");
    item.appendChild(buildPlayer(video));

    var body = el("div", "video-body");
    var meta = el("div", "video-meta");
    meta.appendChild(el("span", "video-number", pad(index + 1)));
    if (video.task) meta.appendChild(el("span", "tag tag-task", video.task));
    if (video.kind) meta.appendChild(el("span", "tag", video.kind));
    body.appendChild(meta);
    body.appendChild(el("h3", "video-title", video.title));
    body.appendChild(el("p", "video-recommendation", video.recommendation));

    var link = el("a", "video-link", "在 YouTube 上觀看");
    link.href = "https://www.youtube.com/watch?v=" + video.youtubeId;
    link.target = "_blank";
    link.rel = "noopener";
    body.appendChild(link);

    item.appendChild(body);
    return item;
  }

  function isShown(video) {
    // 預設只顯示「精選」；沒標記的也當成精選。
    return (
      video &&
      typeof video.title === "string" &&
      YOUTUBE_ID.test(video.youtubeId || "") &&
      (!video.tier || video.tier === "精選")
    );
  }

  function isSafeLink(url) {
    return typeof url === "string" && /^https:\/\//.test(url);
  }

  // ---- 近期行程（月曆） ----
  // 圖示是寫死在這裡的 SVG，資料檔只用類型名稱來挑圖示，不會把資料當成 HTML。
  var ICONS={
 "舞台":'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
 "巡演":'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>',
 "發行":'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>',
 "電視":'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M8 2l4 4 4-4"/>',
 "YouTube":'<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9.5v5l4.5-2.5z"/>',
 "EVENT":'<path d="M4 8a2 2 0 0 0 2-2h12a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H6a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/>'
};

  // 成員代表圖：用 ANITEEZ 角色的動物，以一般 emoji 表示（不是官方角色圖）。
  // 網站上一律顯示中文名；英文名只是為了相容舊資料。
  var MEMBERS = [
    ["弘中", "\u{1F43F}\uFE0F", "Hongjoong"],
    ["星化", "\u{1F430}", "Seonghwa"],
    ["潤浩", "\u{1F436}", "Yunho"],
    ["呂尚", "\u{1F429}", "Yeosang"],
    ["崔傘", "\u{1F431}", "San"],
    ["旼琦", "\u{1F425}", "Mingi"],
    ["友榮", "\u{1F408}\u200D\u2B1B", "Wooyoung"],
    ["鍾浩", "\u{1F43B}", "Jongho"]
  ];

  function findMember(name) {
    var key = String(name || "").trim().toLowerCase();
    for (var i = 0; i < MEMBERS.length; i++) {
      if (MEMBERS[i][0] === key || MEMBERS[i][2].toLowerCase() === key) return MEMBERS[i];
    }
    return null;
  }

  function memberEmoji(name) {
    var member = findMember(name);
    return member ? member[1] : "";
  }

  // 出演成員可以是清單，也可以是用「、」隔開的一串字；英文名會換成中文名。
  function memberNames(event) {
    var raw = event.members;
    if (!raw) return [];
    var list = Array.isArray(raw) ? raw : String(raw).split(/[、,，\/]/);
    return list.map(function (n) {
      var member = findMember(n);
      return member ? member[0] : String(n).trim();
    }).filter(function (n) { return n !== ""; });
  }

  var ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

  function icon(kind) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "ic");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = ICONS[kind] || ICONS.EVENT;
    return svg;
  }

  function todayInTaipei() {
    try {
      return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" });
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function monthKey(date) {
    return date.slice(0, 7);
  }

  function isValidEvent(event) {
    return (
      event &&
      typeof event.title === "string" &&
      event.title !== "" &&
      ISO_DATE.test(event.start || "") &&
      ISO_DATE.test(event.until || "") &&
      event.start <= event.until
    );
  }

  function eventMonths(events) {
    var months = [];
    events.forEach(function (event) {
      var y = +event.start.slice(0, 4);
      var m = +event.start.slice(5, 7);
      var endY = +event.until.slice(0, 4);
      var endM = +event.until.slice(5, 7);
      while (y < endY || (y === endY && m <= endM)) {
        var key = y + "-" + pad(m);
        if (months.indexOf(key) < 0) months.push(key);
        m += 1;
        if (m > 12) { m = 1; y += 1; }
      }
    });
    return months.sort();
  }

  // 行程列表的一列：首頁月曆和成員簡介共用。
  function buildScheduleItem(event, today, highlighted) {
    var item = el("li", "schedule-item");
    if (highlighted) item.classList.add("hl");
    var ended = event.until < today;
    if (ended) item.classList.add("done");
    var when = el("div");
    when.appendChild(el("p", "schedule-when", event.when || event.start));
    if (event.time) when.appendChild(el("p", "schedule-time", event.time));
    if (ended) when.appendChild(el("p", "schedule-time", "已結束"));
    item.appendChild(when);
    var body = el("div");
    var head = el("div", "schedule-head");
    var tag = el("span", "tag");
    tag.appendChild(icon(event.kind));
    tag.appendChild(document.createTextNode(event.kind || "EVENT"));
    head.appendChild(tag);
    head.appendChild(el("h3", "schedule-title", event.title));
    body.appendChild(head);
    if (memberNames(event).length) {
      body.appendChild(el("p", "schedule-place", "出演成員：" + memberNames(event).map(function (name) {
        var mark = memberEmoji(name);
        return mark ? mark + " " + name : name;
      }).join("、")));
    }
    if (event.place) body.appendChild(el("p", "schedule-place", event.place));
    if (event.note) body.appendChild(el("p", "schedule-note", event.note));
    item.appendChild(body);
    return item;
  }

  function renderSchedule(schedule) {
    var events = (schedule.events || []).filter(isValidEvent);
    if (!events.length) return;
    var today = todayInTaipei();
    var months = eventMonths(events);
    var index = months.indexOf(monthKey(today));
    if (index < 0) {
      index = 0;
      while (index < months.length - 1 && months[index] < monthKey(today)) index += 1;
    }
    var selected = null;

    setText("schedule-heading", schedule.heading);
    setText("schedule-lead", schedule.lead);
    if (schedule.updated) setText("schedule-updated", "最後更新：" + schedule.updated);

    var legend = document.getElementById("cal-legend");
    Object.keys(ICONS).forEach(function (kind) {
      var item = el("span");
      item.appendChild(icon(kind));
      item.appendChild(document.createTextNode(kind));
      legend.appendChild(item);
    });
    var memberLegend = document.getElementById("cal-members");
    MEMBERS.forEach(function (member) {
      var item = el("span");
      item.appendChild(el("span", "mem", member[1]));
      item.appendChild(document.createTextNode(member[0]));
      memberLegend.appendChild(item);
    });

    function onDay(event, day) {
      return !event.tba && event.start <= day && event.until >= day;
    }

    function draw() {
      var key = months[index];
      var y = +key.slice(0, 4);
      var m = +key.slice(5, 7);
      setText("cal-month", y + " 年 " + m + " 月");
      document.getElementById("cal-prev").disabled = index === 0;
      document.getElementById("cal-next").disabled = index === months.length - 1;

      var grid = document.getElementById("cal-grid");
      grid.replaceChildren();
      "日一二三四五六".split("").forEach(function (w) {
        grid.appendChild(el("div", "cal-wd", w));
      });
      var first = new Date(y, m - 1, 1).getDay();
      var days = new Date(y, m, 0).getDate();
      for (var i = 0; i < first; i++) grid.appendChild(el("div", "cal-day blank"));
      for (var d = 1; d <= days; d++) {
        var day = key + "-" + pad(d);
        var on = events.filter(function (event) { return onDay(event, day); });
        var cell = el(on.length ? "button" : "div", "cal-day");
        if (day === today) cell.classList.add("today");
        if (day < today) cell.classList.add("past");
        if (day === selected) cell.classList.add("sel");
        cell.appendChild(el("span", "num", String(d)));
        if (on.length) {
          cell.type = "button";
          cell.classList.add("has");
          cell.setAttribute(
            "aria-label",
            m + "月" + d + "日：" + on.map(function (event) { return event.title; }).join("、")
          );
          var icons = el("span", "ics");
          on.map(function (event) { return event.kind; })
            .filter(function (kind, n, all) { return all.indexOf(kind) === n; })
            .forEach(function (kind) { icons.appendChild(icon(kind)); });
          cell.appendChild(icons);
          var who = [];
          on.forEach(function (event) {
            memberNames(event).forEach(function (name) {
              var mark = memberEmoji(name);
              if (mark && who.indexOf(mark) < 0) who.push(mark);
            });
          });
          if (who.length) cell.appendChild(el("span", "mems", who.join("")));
          cell.appendChild(el("span", "lab", on.map(function (event) { return event.short || event.title; }).join("・")));
          cell.addEventListener("click", pick(day));
        }
        grid.appendChild(cell);
      }

      var list = document.getElementById("schedule-list");
      list.replaceChildren();
      var inMonth = events.filter(function (event) {
        return monthKey(event.start) <= key && monthKey(event.until) >= key;
      });
      var mine = inMonth.filter(function (event) {
        return event.until >= today || (selected && onDay(event, selected));
      });
      if (!mine.length) {
        list.appendChild(el("li", "schedule-empty", inMonth.length
          ? "這個月的行程都已結束，點日曆上的日期可以查看。"
          : "這個月還沒有公布的行程。"));
      }
      mine.forEach(function (event) {
        list.appendChild(buildScheduleItem(event, today, selected && onDay(event, selected)));
      });
    }

    function pick(day) {
      return function () {
        selected = selected === day ? null : day;
        draw();
        var target = document.querySelector(".schedule-item.hl");
        if (target) {
          var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          target.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "nearest" });
        }
      };
    }

    document.getElementById("cal-prev").addEventListener("click", function () {
      if (index > 0) { index -= 1; selected = null; draw(); }
    });
    document.getElementById("cal-next").addEventListener("click", function () {
      if (index < months.length - 1) { index += 1; selected = null; draw(); }
    });

    draw();
    document.getElementById("schedule").hidden = false;
    // 從成員簡介連過來時，區塊是資料讀完才出現的，要自己捲過去。
    if (location.hash === "#schedule") document.getElementById("schedule").scrollIntoView();
  }

  function isFeatured(entry) {
    return !entry.tier || entry.tier === "精選";
  }

  function cleanList(list) {
    return (Array.isArray(list) ? list : []).filter(function (x) {
      return typeof x === "string" && x.trim();
    });
  }

  function seatRow(names) {
    var row = el("div", "tmi-seat-row");
    names.forEach(function (n) {
      row.appendChild(el("span", "tmi-seat", n));
    });
    return row;
  }

  // 「原始出處」的圖示：直播訊號。
  function liveIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "tmi-origin-icon");
    svg.setAttribute("aria-label", "原始出處");
    svg.setAttribute("role", "img");
    svg.innerHTML =
      '<circle cx="12" cy="12" r="2.2"/>' +
      '<path d="M8.2 15.8a5.4 5.4 0 0 1 0-7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.4 18.6a9.3 9.3 0 0 1 0-13.2M18.6 5.4a9.3 9.3 0 0 1 0 13.2"/>';
    return svg;
  }

  function buildTmi(entry) {
    var item = el("li", "tmi-item");
    var names = tmiMembers(entry);
    if (names.length) {
      var who = el("p", "tmi-who");
      names.forEach(function (name) {
        var mark = MEMBERS[TMI_MEMBERS.indexOf(name)];
        who.appendChild(el("span", "tmi-who-name", (mark ? mark[1] + " " : "") + name));
      });
      item.appendChild(who);
    }
    item.appendChild(el("h3", "tmi-title", entry.title));
    // 內文跟標題一樣（只差句號）就不重複顯示。
    var text = String(entry.text || "").trim();
    if (text && text.replace(/[。.]$/, "") !== entry.title.trim()) {
      item.appendChild(el("p", "tmi-text", text));
    }

    var details = (entry.details || []).filter(function (d) {
      return typeof d === "string" && d.trim();
    });
    if (details.length) {
      var ul = el("ul", "tmi-details");
      details.forEach(function (d) {
        ul.appendChild(el("li", "", d));
      });
      item.appendChild(ul);
    }

    var seating = entry.seating || {};
    var top = cleanList(seating.top);
    var bottom = cleanList(seating.bottom);
    if (top.length || bottom.length) {
      var seat = el("figure", "tmi-seating");
      seat.appendChild(el("figcaption", "tmi-seating-label", "座位示意"));
      seat.appendChild(seatRow(top));
      seat.appendChild(el("div", "tmi-table", "桌子"));
      seat.appendChild(seatRow(bottom));
      item.appendChild(seat);
    }

    var links = (entry.links || []).filter(function (l) {
      return l && isSafeLink(l.url);
    });
    var origin = String(entry.origin || "").trim();
    if (links.length || origin) {
      var row = el("p", "tmi-links");
      if (origin) {
        var o = el("span", "tmi-origin");
        o.appendChild(liveIcon());
        o.appendChild(document.createTextNode(origin));
        o.title = "原始出處";
        row.appendChild(o);
      }
      links.forEach(function (l) {
        var a = el("a", "", l.label || l.url);
        a.href = l.url;
        a.target = "_blank";
        a.rel = "noopener";
        row.appendChild(a);
      });
      item.appendChild(row);
    }
    return item;
  }

  // 同一份 app.js 給首頁和 TMI 分頁共用：頁面上有哪個區塊才畫哪個。
  function has(id) {
    return !!document.getElementById(id);
  }

  function render(data) {
    var site = data.site || {};
    var mustWatch = data.mustWatch || {};
    var more = data.more || {};
    var tmi = data.tmi || {};

    if (site.name) {
      setText("site-name", site.name);
      var pageTitle = document.body.getAttribute("data-title");
      document.title = pageTitle ? pageTitle + "｜" + site.name : site.name;
    }
    if (has("preview-banner")) document.getElementById("preview-banner").hidden = !site.preview;
    setText("unofficial-notice", site.unofficialNotice);
    setText("footer-notice", site.footerNotice);

    if (has("must-watch")) renderMustWatch(mustWatch);
    if (has("schedule")) renderSchedule(data.schedule || {});
    if (has("tmi")) renderTmi(tmi);
    if (has("members")) renderMembers(data);
    if (has("about")) renderAbout(data.about || {});
    if (has("timeline")) renderTimeline(data.timeline || {});
    if (has("more")) renderMore(more);
    if (has("schedule-link")) linkSchedule(data.schedule || {});
  }

  // 最近的一場行程：電腦在滑鼠移到按鈕時提示，手機沒有滑鼠，改放在月曆上方（由 CSS 決定）。
  function showNextEvent(schedule, link) {
    var today = todayInTaipei();
    var next = (schedule.events || []).filter(function (event) {
      return isValidEvent(event) && !event.tba && event.until >= today;
    }).sort(function (a, b) { return a.start.localeCompare(b.start); })[0];
    if (!next) return;
    // 巡演的短名只有城市，前面補「巡演」才看得懂。
    var name = next.short ? (next.kind === "巡演" ? "巡演 " : "") + next.short : next.title;
    ["next-tip", "next-line"].forEach(function (id) {
      var box = document.getElementById(id);
      box.appendChild(el("span", "next-label", next.start <= today ? "今天" : "下一個行程"));
      box.appendChild(el("span", "next-date", next.when || next.start));
      box.appendChild(el("span", "", name));
      box.hidden = false;
    });
    link.setAttribute("aria-describedby", "next-tip");
  }

  // 沒有行程時區塊不會出現，按鈕也跟著收起來。
  function linkSchedule(schedule) {
    var link = document.getElementById("schedule-link");
    link.hidden = document.getElementById("schedule").hidden;
    showNextEvent(schedule, link);
    // 內容是載入後才長出來的，直接開 index.html#schedule 時要在這裡補捲動。
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  }

  function renderMustWatch(mustWatch) {
    document.getElementById("must-watch").hidden = mustWatch.hidden === true;
    setText("must-watch-heading", mustWatch.heading);
    setText("must-watch-lead", mustWatch.lead);
    var list = document.getElementById("video-list");
    (mustWatch.videos || []).filter(isShown).forEach(function (video, index) {
      list.appendChild(buildVideo(video, index));
    });
  }

  // TMI 的成員篩選用中文名，順序和圖示跟行程月曆的 MEMBERS 一致。
  var TMI_MEMBERS = MEMBERS.map(function (m) { return m[0]; });

  function tmiMembers(entry) {
    return cleanList(entry.members).map(function (n) { return n.trim(); });
  }

  // 搜尋時比對的文字：標題、內容、細項、座位、出處、成員、連結文字。
  function tmiSearchText(entry) {
    var seating = entry.seating || {};
    return [entry.title, entry.text, entry.origin, entry.date]
      .concat(cleanList(entry.details), cleanList(seating.top), cleanList(seating.bottom), tmiMembers(entry))
      .concat((entry.links || []).map(function (l) { return l && l.label; }))
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
  }

  function renderTmi(tmi) {
    var tmiItems = (tmi.items || []).filter(function (entry) {
      return entry && typeof entry.title === "string" && isFeatured(entry);
    });
    if (!tmiItems.length) return;
    setText("tmi-lead", tmi.lead);
    tmiItems.forEach(function (entry) {
      entry._search = tmiSearchText(entry);
    });

    var state = { member: "", query: "" };
    var tmiList = document.getElementById("tmi-list");
    var empty = document.getElementById("tmi-empty");
    var count = document.getElementById("tmi-count");

    // 成員篩選按鈕：八位都列出來，還沒有 TMI 的成員點了會顯示找不到。
    var filters = document.getElementById("tmi-members");
    var used = TMI_MEMBERS;
    var chips = [];
    function addChip(value, label) {
      var chip = el("button", "tmi-chip", label);
      chip.type = "button";
      chip.setAttribute("aria-pressed", value === state.member ? "true" : "false");
      chip.addEventListener("click", function () {
        state.member = value;
        chips.forEach(function (c) {
          c.button.setAttribute("aria-pressed", c.value === value ? "true" : "false");
        });
        draw();
      });
      chips.push({ value: value, button: chip });
      filters.appendChild(chip);
    }
    addChip("", "全部");
    used.forEach(function (name) {
      var mark = MEMBERS[TMI_MEMBERS.indexOf(name)];
      addChip(name, (mark ? mark[1] + " " : "") + name);
    });

    var search = document.getElementById("tmi-search");
    search.addEventListener("input", function () {
      state.query = search.value.trim().toLowerCase();
      draw();
    });

    // 時間軸：同一天的排在一起，新的日期在上面，沒填日期的放最後；同一天裡照資料檔的順序。
    function draw() {
      var words = state.query.split(/\s+/).filter(Boolean);
      var shown = tmiItems.filter(function (entry) {
        if (state.member && tmiMembers(entry).indexOf(state.member) < 0) return false;
        return words.every(function (w) { return entry._search.indexOf(w) >= 0; });
      });

      var days = {};
      var order = [];
      shown.forEach(function (entry) {
        var key = entry.date || "";
        if (!days[key]) {
          days[key] = [];
          order.push(key);
        }
        days[key].push(entry);
      });
      order.sort(function (a, b) {
        if (!a) return 1;
        if (!b) return -1;
        return b.localeCompare(a);
      });

      tmiList.replaceChildren();
      order.forEach(function (key) {
        var day = el("li", "tmi-day");
        var label;
        if (key) {
          label = el("time", "tmi-date", key.replace(/-/g, "."));
          label.dateTime = key;
        } else {
          label = el("span", "tmi-date", "日期未定");
        }
        day.appendChild(label);
        var entries = el("ul", "tmi-entries");
        days[key].forEach(function (entry) {
          entries.appendChild(buildTmi(entry));
        });
        day.appendChild(entries);
        tmiList.appendChild(day);
      });

      var filtered = state.member || words.length;
      count.textContent = filtered ? "找到 " + shown.length + " 則" : "共 " + tmiItems.length + " 則";
      empty.hidden = shown.length > 0;
      tmiList.hidden = shown.length === 0;
    }

    draw();
    document.getElementById("tmi").hidden = false;
  }

  // ---- 成員簡介 ----
  // 列表和單一成員共用 members.html，用網址的 # 切換（例如 members.html#hongjoong），
  // 這樣上一頁按鈕和分享連結都能用。
  function renderMembers(data) {
    var section = data.members || {};
    var profiles = (section.items || []).map(function (profile) {
      return { mark: findMember(profile && profile.name), profile: profile };
    }).filter(function (p) { return p.mark; });
    if (!profiles.length) return;

    var today = todayInTaipei();
    var events = ((data.schedule || {}).events || []).filter(isValidEvent);
    var tmiItems = ((data.tmi || {}).items || []).filter(function (entry) {
      return entry && typeof entry.title === "string" && isFeatured(entry);
    });
    var grid = document.getElementById("member-grid");
    var detail = document.getElementById("member-detail");
    var baseTitle = document.title;

    function slug(p) { return p.mark[2].toLowerCase(); }

    function names(p) {
      return [p.mark[2], p.profile.korean].filter(Boolean).join("・");
    }

    profiles.forEach(function (p) {
      var li = el("li");
      var card = el("a", "member-card");
      card.href = "#" + slug(p);
      var emoji = el("span", "member-emoji", p.mark[1]);
      emoji.setAttribute("aria-hidden", "true");
      card.appendChild(emoji);
      card.appendChild(el("span", "member-name", p.mark[0]));
      card.appendChild(el("span", "member-alias", names(p)));
      if (p.profile.role) card.appendChild(el("span", "member-role", p.profile.role));
      li.appendChild(card);
      grid.appendChild(li);
    });
    setText("members-lead", section.lead);

    // 單一成員頁上方的切換列：「全部」回到八張卡片，其他直接換成那位成員。
    var switcher = document.getElementById("member-switch");
    var tabs = [];
    function addTab(key, label) {
      var tab = el("a", "tmi-chip", label);
      tab.href = "#" + key;
      tabs.push({ key: key, link: tab });
      switcher.appendChild(tab);
    }
    addTab("", "全部");
    profiles.forEach(function (p) { addTab(slug(p), p.mark[1] + " " + p.mark[0]); });
    var sourceLine = document.getElementById("members-source");
    (section.sources || []).filter(function (s) {
      return s && s.label && isSafeLink(s.url);
    }).forEach(function (s, index) {
      sourceLine.appendChild(document.createTextNode((index ? "，" : "") + (s.text || "") + " "));
      var a = el("a", "", s.label);
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener";
      sourceLine.appendChild(a);
    });

    function block(title, content) {
      var box = el("section", "member-block");
      box.appendChild(el("h3", "member-block-title", title));
      box.appendChild(content);
      detail.appendChild(box);
    }

    // 只列個人行程（有標成員的），跟首頁近期行程一樣由早到晚。
    function ownEvents(name) {
      return events.filter(function (event) {
        return memberNames(event).indexOf(name) >= 0;
      }).sort(function (a, b) { return a.start.localeCompare(b.start); });
    }

    // 已結束的先收起來，按按鈕才顯示。
    function buildOwnSchedule(own) {
      var box = el("div");
      var list = el("ol", "schedule-list");
      var past = [];
      own.forEach(function (event) {
        var item = buildScheduleItem(event, today, false);
        if (event.until < today) {
          item.hidden = true;
          past.push(item);
        }
        list.appendChild(item);
      });
      if (past.length === own.length) {
        list.appendChild(el("li", "schedule-empty", "目前沒有新的個人行程。"));
      }
      if (past.length) {
        var open = false;
        var label = "看已結束的行程（" + past.length + "）";
        var toggle = el("button", "past-toggle", label);
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", "false");
        toggle.addEventListener("click", function () {
          open = !open;
          past.forEach(function (item) { item.hidden = !open; });
          toggle.textContent = open ? "收起已結束的行程" : label;
          toggle.setAttribute("aria-expanded", String(open));
        });
        box.appendChild(toggle);
      }
      box.appendChild(list);
      return box;
    }

    function drawDetail(p) {
      var name = p.mark[0];
      detail.replaceChildren();

      var head = el("div", "member-head");
      var emoji = el("span", "member-emoji", p.mark[1]);
      emoji.setAttribute("aria-hidden", "true");
      head.appendChild(emoji);
      var headText = el("div");
      var title = el("h2", "member-detail-name", p.profile.fullName || name);
      title.tabIndex = -1;
      headText.appendChild(title);
      headText.appendChild(el("p", "member-alias",
        [p.mark[2], p.profile.koreanFull || p.profile.korean].filter(Boolean).join("・")));
      head.appendChild(headText);
      detail.appendChild(head);

      var facts = el("dl", "member-facts");
      [
        ["生日", ISO_DATE.test(p.profile.birthday || "") ? p.profile.birthday.replace(/-/g, ".") : ""],
        ["擔當", p.profile.role]
      ].forEach(function (fact) {
        if (!fact[1]) return;
        var row = el("div");
        row.appendChild(el("dt", "", fact[0]));
        row.appendChild(el("dd", "", fact[1]));
        facts.appendChild(row);
      });
      detail.appendChild(facts);
      if (p.profile.intro) detail.appendChild(el("p", "member-intro", p.profile.intro));

      block("個人行程", buildOwnSchedule(ownEvents(name)));
      var more = el("a", "member-more", "團體行程看首頁月曆 →");
      more.href = "./#schedule";
      detail.lastChild.appendChild(more);

      var related = tmiItems.filter(function (entry) { return tmiMembers(entry).indexOf(name) >= 0; });
      related.sort(function (a, b) { return (b.date || "").localeCompare(a.date || ""); });
      if (related.length) {
        var entries = el("ul", "tmi-entries");
        related.forEach(function (entry) { entries.appendChild(buildTmi(entry)); });
        block("TMI", entries);
      } else {
        block("TMI", el("p", "member-empty", "還沒有 TMI。"));
      }
      return title;
    }

    function show(changed) {
      var key = location.hash.slice(1).toLowerCase();
      var picked = profiles.filter(function (p) { return slug(p) === key; })[0];
      var switching = !detail.hidden;
      grid.hidden = !!picked;
      document.getElementById("members-source").hidden = !!picked;
      detail.hidden = !picked;
      switcher.hidden = !picked;
      tabs.forEach(function (tab) {
        if (picked && tab.key === key) tab.link.setAttribute("aria-current", "page");
        else tab.link.removeAttribute("aria-current");
      });
      document.title = picked ? picked.mark[0] + "｜" + baseTitle : baseTitle;
      if (picked) {
        var title = drawDetail(picked);
        // 在切換列之間換人時，畫面和焦點都留在原地，可以一直點下去。
        if (switching) return;
        if (changed) title.focus({ preventScroll: true });
        switcher.scrollIntoView({ block: "start" });
      } else if (changed) {
        window.scrollTo(0, 0);
      }
    }

    window.addEventListener("hashchange", function () { show(true); });
    document.getElementById("members").hidden = false;
    show(false);
  }

  // 一行一段；空行略過。
  function addParagraphs(box, text, className) {
    String(text || "").split(/\n+/).forEach(function (line) {
      if (line.trim()) box.appendChild(el("p", className, line.trim()));
    });
  }

  // 滑鼠移到連結時，用 X 官方的嵌入頁預覽貼文；圖片由 X 載入，網站不存圖。
  // 手機沒有滑鼠，直接點開貼文。預覽載入失敗時會自己收起來，連結不受影響。
  var X_POST = /^https:\/\/(?:x|twitter)\.com\/\w+\/status\/(\d+)/;
  var X_EMBED = "https://platform.twitter.com";
  var PREVIEW_WIDTH = 300;

  function addPostPreview(link, list, postUrl) {
    var match = X_POST.exec(postUrl || "");
    if (!match || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var box, frame, height = 0, ready = false, active = false, failTimer;

    function place() {
      // 放在整排標籤的右邊，才不會蓋住其他版本；畫面不夠高就等比例縮小。
      var scale = Math.min(1, (window.innerHeight - 24) / (height || 1));
      var shown = height ? height * scale : 60;
      var chips = list.getBoundingClientRect();
      var right = list.lastElementChild.getBoundingClientRect().right;
      frame.style.transform = "scale(" + scale + ")";
      box.style.width = PREVIEW_WIDTH * scale + "px";
      box.style.height = shown + "px";
      box.style.left = Math.max(12, Math.min(right + 16, window.innerWidth - PREVIEW_WIDTH * scale - 12)) + "px";
      box.style.top = Math.max(12, Math.min(chips.top - shown / 2, window.innerHeight - shown - 12)) + "px";
    }

    function load() {
      if (box) return;
      box = el("div", "post-preview", "載入預覽中…");
      box.setAttribute("aria-hidden", "true");
      box.hidden = true;
      frame = document.createElement("iframe");
      frame.tabIndex = -1;
      frame.title = "貼文預覽";
      frame.src = X_EMBED + "/embed/Tweet.html?dnt=true&theme=dark&lang=zh-tw&id=" + match[1];
      box.appendChild(frame);
      document.body.appendChild(box);
      window.addEventListener("message", function (event) {
        if (event.origin !== X_EMBED || event.source !== frame.contentWindow) return;
        var message = event.data && event.data["twttr.embed"];
        var params = (message && message.params && message.params[0]) || {};
        if (message && message.method === "twttr.private.resize" && params.height > 0) {
          height = params.height;
          frame.style.height = height + "px";
          ready = true;
          box.classList.add("is-ready");
          if (active) place();
        }
      });
    }

    function show() {
      load();
      active = true;
      box.hidden = false;
      place();
      clearTimeout(failTimer);
      failTimer = setTimeout(function () { if (!ready) hide(); }, 10000);
    }

    function hide() {
      active = false;
      clearTimeout(failTimer);
      if (box) box.hidden = true;
    }

    // 滑鼠進到這一排就先載入，移到各版本時比較快出現。
    list.addEventListener("mouseenter", load);
    link.addEventListener("mouseenter", show);
    link.addEventListener("mouseleave", hide);
    link.addEventListener("focus", show);
    link.addEventListener("blur", hide);
    link.addEventListener("keydown", function (event) { if (event.key === "Escape") hide(); });
    window.addEventListener("scroll", hide, { passive: true });
  }

  function renderAbout(about) {
    if (!about.heading || !about.text) return;
    setText("about-heading", about.heading);
    addParagraphs(document.getElementById("about-text"), about.text);
    var facts = el("dl", "about-facts");
    (about.facts || []).forEach(function (fact) {
      if (!fact || !fact.label || !fact.text) return;
      var row = el("div");
      row.appendChild(el("dt", "", fact.label));
      var value = el("dd", "", fact.text);
      var tags = (fact.tags || []).filter(function (tag) { return tag && tag.text; });
      if (tags.length) {
        var list = el("ul", "about-tags");
        tags.forEach(function (tag) {
          var li = el("li");
          var chip = el(isSafeLink(tag.url) ? "a" : "span", "tag", tag.text);
          if (chip.tagName === "A") {
            chip.href = tag.url;
            chip.target = "_blank";
            chip.rel = "noopener";
            addPostPreview(chip, list, tag.preview || tag.url);
          }
          li.appendChild(chip);
          list.appendChild(li);
        });
        value.appendChild(list);
      }
      row.appendChild(value);
      facts.appendChild(row);
    });
    if (facts.children.length) document.getElementById("about").appendChild(facts);
    document.getElementById("about").hidden = false;
  }

  // ---- 年表（時間軸） ----
  // 日期可以是 YYYY-MM-DD 或 YYYY-MM；沒填日期的歸在最前面的「出道前」。
  var TIMELINE_DATE = /^\d{4}-\d{2}(-\d{2})?$/;
  var ALBUM_KINDS = ["韓國專輯", "日本專輯"];

  function renderTimeline(timeline) {
    var items = (timeline.items || []).filter(function (item) {
      return item && typeof item.title === "string" && item.title &&
        (!item.date || TIMELINE_DATE.test(item.date));
    });
    if (!items.length) return;
    // 沒日期的照資料檔順序放最前面，其他由舊到新。
    items = items.map(function (item, n) { return { item: item, n: n }; }).sort(function (a, b) {
      return (a.item.date || "").localeCompare(b.item.date || "") || a.n - b.n;
    }).map(function (x) { return x.item; });

    var today = todayInTaipei();
    var list = document.getElementById("timeline-list");
    var years = document.getElementById("timeline-years");
    var count = document.getElementById("timeline-count");
    setText("timeline-lead", timeline.lead);

    var FILTERS = [
      ["★ 大事記", function (item) { return item.star === true; }],
      ["韓國專輯", function (item) { return item.kind === "韓國專輯"; }],
      ["日本專輯", function (item) { return item.kind === "日本專輯"; }],
      ["全部", function () { return true; }]
    ];
    var chips = FILTERS.map(function (filter, index) {
      var chip = el("button", "tmi-chip", filter[0]);
      chip.type = "button";
      chip.addEventListener("click", function () { draw(index); });
      document.getElementById("timeline-filters").appendChild(chip);
      return chip;
    });

    function buildEntry(item) {
      var entry = el("li", "tl-item" + (item.star ? " star" : ""));
      var meta = el("p", "tl-meta");
      if (item.date) {
        var time = el("time", "tl-date", item.date.length > 7
          ? item.date.slice(5).replace("-", ".")
          : +item.date.slice(5, 7) + " 月");
        time.dateTime = item.date;
        meta.appendChild(time);
      }
      if (item.kind) meta.appendChild(el("span", "tag", item.kind));
      if (item.date && item.date > today) meta.appendChild(el("span", "tag tag-task", "即將到來"));
      entry.appendChild(meta);
      var isAlbum = ALBUM_KINDS.indexOf(item.kind) >= 0;
      entry.appendChild(el("h3", "tl-title", isAlbum ? "《" + item.title.replace(/（(.+)）$/, "》（$1）") + (/）$/.test(item.title) ? "" : "》") : item.title));
      addParagraphs(entry, item.text, "tl-text");
      if (item.songs) entry.appendChild(el("p", "tl-songs", "代表歌曲：" + item.songs));
      if (YOUTUBE_ID.test(item.youtubeId || "")) {
        var player = buildPlayer({ title: item.title, youtubeId: item.youtubeId, startAt: item.startAt });
        player.classList.add("tl-player");
        entry.appendChild(player);
      }
      var links = (item.links || []).filter(function (l) { return l && isSafeLink(l.url); });
      if (links.length) {
        var row = el("p", "tmi-links tl-links");
        links.forEach(function (l) {
          var a = el("a", "", l.label || l.url);
          a.href = l.url;
          a.target = "_blank";
          a.rel = "noopener";
          row.appendChild(a);
        });
        entry.appendChild(row);
      }
      return entry;
    }

    function draw(active) {
      chips.forEach(function (chip, n) { chip.setAttribute("aria-pressed", n === active ? "true" : "false"); });
      var shown = items.filter(FILTERS[active][1]);
      count.textContent = "共 " + shown.length + " 件";
      list.replaceChildren();
      years.replaceChildren();
      var current = null;
      var entries;
      shown.forEach(function (item) {
        var year = item.date ? item.date.slice(0, 4) : "出道前";
        if (year !== current) {
          current = year;
          var section = el("section", "tl-year");
          section.id = item.date ? "y" + year : "before";
          section.appendChild(el("h2", "tl-year-title", year));
          entries = el("ol", "tl-items");
          section.appendChild(entries);
          list.appendChild(section);
          var jump = el("a", "", item.date ? "’" + year.slice(2) : year);
          jump.href = "#" + section.id;
          if (item.date) jump.setAttribute("aria-label", year + " 年");
          years.appendChild(jump);
        }
        if (item.era) entries.appendChild(el("li", "tl-era", item.era + " 時期"));
        entries.appendChild(buildEntry(item));
      });
      markYear();
    }

    // 年份列標出目前看到的年份。
    function markYear() {
      var line = years.getBoundingClientRect().height < 100 ? 120 : window.innerHeight / 3;
      var sections = list.children;
      var now = 0;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].getBoundingClientRect().top <= line) now = i;
      }
      for (var j = 0; j < years.children.length; j++) {
        var link = years.children[j];
        if (j !== now) link.removeAttribute("aria-current");
        else if (!link.hasAttribute("aria-current")) {
          link.setAttribute("aria-current", "true");
          // 手機上年份列可以左右滑，把目前年份帶進畫面。
          years.scrollLeft = link.offsetLeft - years.clientWidth / 2 + link.offsetWidth / 2;
        }
      }
    }

    var sourceLine = document.getElementById("timeline-source");
    (timeline.sources || []).filter(function (s) {
      return s && s.label && isSafeLink(s.url);
    }).forEach(function (s, index) {
      sourceLine.appendChild(document.createTextNode((index ? "，" : "") + (s.text || "") + " "));
      var a = el("a", "", s.label);
      a.href = s.url;
      a.target = "_blank";
      a.rel = "noopener";
      sourceLine.appendChild(a);
    });

    document.getElementById("timeline").hidden = false;
    draw(0);
    window.addEventListener("scroll", markYear, { passive: true });
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  }

  function renderMore(more) {
    setText("more-heading", more.heading);
    setText("more-lead", more.lead);
    var links = document.getElementById("more-links");
    (more.links || []).forEach(function (entry) {
      if (!entry || !isSafeLink(entry.url)) return;
      var li = el("li");
      var a = el("a", "", entry.label || entry.url);
      a.href = entry.url;
      a.target = "_blank";
      a.rel = "noopener";
      li.appendChild(a);
      if (entry.note) li.appendChild(el("p", "more-note", entry.note));
      links.appendChild(li);
    });
  }

  function showError() {
    var box = document.getElementById("load-error");
    box.textContent =
      "內容暫時讀不出來。如果你剛改過內容，可能是資料檔的格式有誤，請回到編輯器檢查後再儲存一次。";
    box.hidden = false;
  }

  fetch("data/content.json", { cache: "no-cache" })
    .then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    })
    .then(render)
    .catch(showError);
})();
