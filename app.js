(() => {
  "use strict";

  const STORAGE_KEY = "wakashi_android_m3_v5";

  const STUDENT_LABELS = {
    elementary: "小学生",
    junior: "中学生",
    high: "高校生",
    univ: "大学生・専門",
    parent: "親・大人"
  };

  const TAB_TITLES = {
    "tab-home": "わかし",
    "tab-review": "承認・交渉",
    "tab-bank": "銀行・換金",
    "tab-history": "通帳・ランク"
  };

  const RANKS = [
    { min: 0, name: "見習いワカシ", next: "出世イナダ", nextMin: 1000 },
    { min: 1000, name: "出世イナダ", next: "頼れるワラサ", nextMin: 2500 },
    { min: 2500, name: "頼れるワラサ", next: "伝説のブリ", nextMin: 5000 },
    { min: 5000, name: "伝説のブリ", next: null, nextMin: null }
  ];

  const TEMPLATES = {
    chore: [
      { title: "お風呂わかし＋浴槽洗い", amount: 120, note: "お湯はりまで完了" },
      { title: "食器洗い＆片づけ", amount: 100, note: "フライパンも洗った" },
      { title: "ゴミ出し", amount: 60, note: "分別して出した" },
      { title: "洗濯物をたたむ", amount: 110, note: "家族全員分" },
      { title: "リビング掃除機", amount: 130, note: "ソファの下まで掃除" }
    ],
    study: [
      { title: "英単語50個暗記", amount: 150, note: "テスト満点クリア" },
      { title: "数学ワーク5ページ", amount: 180, note: "丸つけ・解き直し完了" },
      { title: "集中タイマー45分", amount: 100, note: "スマホなしで完了" },
      { title: "読書メモ1冊分", amount: 120, note: "要点まとめ済み" }
    ],
    reverse: [
      { title: "今夜のごはんをカレーに", amount: 150, note: "残高を使ってリクエスト" },
      { title: "夜ふかし30分延長", amount: 200, note: "明日は休みのため" },
      { title: "駅まで車で送迎", amount: 80, note: "雨予報のため" }
    ]
  };

  function createDefaultState() {
    const now = Date.now();
    return {
      currentUserId: "ren",
      soundEnabled: true,
      theme: "light",
      auth: {
        signedIn: false,
        mode: "none",
        email: "",
        displayName: "",
        photoURL: "",
        age: null,
        studentType: "junior"
      },
      onboardingCompleted: false,
      family: {
        name: "ワダ家",
        inviteCode: "WK-4829",
        boilPoints: 1440,
        boilTarget: 2000,
        boilReward: "週末みんなで回転寿司",
        interestRate: 5,
        boilCelebrated: false
      },
      users: {
        ren: { id: "ren", name: "レン", initial: "レ", role: "child", roleLabel: "子ども", balance: 1450, savings: 500, totalEarned: 1450 },
        mama: { id: "mama", name: "ママ", initial: "マ", role: "parent", roleLabel: "親（管理者）", balance: 5000, savings: 0, totalEarned: 600 },
        mio: { id: "mio", name: "ミオ", initial: "ミ", role: "child", roleLabel: "妹", balance: 780, savings: 200, totalEarned: 780 }
      },
      quests: [
        { id: "q1", cat: "chore", title: "お風呂わかし＆追い焚き準備", reward: 100 },
        { id: "q2", cat: "study", title: "漢字・英単語の小テスト練習", reward: 150 },
        { id: "q3", cat: "chore", title: "玄関の靴をそろえる", reward: 50 }
      ],
      requests: [
        {
          id: "req1",
          fromId: "ren",
          cat: "chore",
          title: "お風呂わかし＋排水溝掃除",
          amount: 150,
          note: "排水溝まで念入りに磨いたから150円どう？",
          photo: null,
          status: "pending",
          negotiation: null,
          createdAt: now - 1000 * 60 * 18
        },
        {
          id: "req2",
          fromId: "ren",
          cat: "study",
          title: "数学ワーク5ページ完了",
          amount: 200,
          note: "テスト範囲の図形を全部解いた",
          photo: null,
          status: "negotiating",
          negotiation: {
            by: "mama",
            proposedAmount: 180,
            comment: "丸つけまで終わったら200円にするよ。今は180円どう？"
          },
          createdAt: now - 1000 * 60 * 75
        }
      ],
      cashouts: [
        {
          id: "co1",
          fromId: "mio",
          method: "PayPay",
          amount: 300,
          memo: "文房具を買いたい",
          status: "pending",
          createdAt: now - 1000 * 60 * 42
        }
      ],
      transactions: [
        { id: "tx1", userId: "ren", type: "in", icon: "menu_book", title: "英単語テスト満点", sub: "ママ承認・ボーナス+30円", amount: 180, createdAt: now - 1000 * 60 * 180 },
        { id: "tx2", userId: "ren", type: "out", icon: "savings", title: "貯金箱へ預け入れ", sub: "月利5%", amount: 200, createdAt: now - 1000 * 60 * 320 },
        { id: "tx3", userId: "mio", type: "in", icon: "cleaning_services", title: "洗濯物たたみ", sub: "ママ承認", amount: 120, createdAt: now - 1000 * 60 * 400 },
        { id: "tx4", userId: "ren", type: "in", icon: "cleaning_services", title: "お風呂わかし＋掃除", sub: "ママ承認", amount: 120, createdAt: now - 1000 * 60 * 900 }
      ]
    };
  }

  let state = loadState();
  if (!state.auth) {
    state.auth = { signedIn: false, mode: "none", email: "", displayName: "", photoURL: "", age: null, studentType: "junior" };
  }
  if (typeof state.onboardingCompleted !== "boolean") {
    state.onboardingCompleted = false;
  }
  if (!state.family.inviteCode) {
    state.family.inviteCode = "WK-4829";
  }
  let selectedStudentType = state.auth.studentType || "junior";
  let activeTab = "tab-home";
  let activeApplyCat = "chore";
  let activeHistoryFilter = "all";
  let pendingPhotoDataUrl = null;
  let audioCtx = null;
  let firebaseAuth = null;
  let lpSlideIdx = 0;
  let lpAutoPlay = true;
  let lpTimer = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return parsed && parsed.users && parsed.family ? parsed : createDefaultState();
    } catch {
      return createDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      showSnackbar("保存容量がいっぱいです");
    }
  }

  function uid(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmt(num) {
    return Number(num || 0).toLocaleString("ja-JP");
  }

  function timeAgo(ts) {
    const m = Math.max(0, Math.floor((Date.now() - ts) / 60000));
    if (m < 1) return "たった今";
    if (m < 60) return `${m}分前`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}時間前`;
    return `${Math.floor(h / 24)}日前`;
  }

  function getRank(totalEarned) {
    let cur = RANKS[0];
    for (const r of RANKS) if (totalEarned >= r.min) cur = r;
    return cur;
  }

  function getCatIcon(cat) {
    if (cat === "study") return "menu_book";
    if (cat === "reverse") return "volunteer_activism";
    return "cleaning_services";
  }

  function getCatLabel(cat) {
    if (cat === "study") return "勉強";
    if (cat === "reverse") return "親へお願い";
    return "お手伝い";
  }

  function currentUser() {
    return state.users[state.currentUserId];
  }

  /* ==================== Theme & Sound ==================== */
  function applyTheme() {
    const theme = state.theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    const iconName = theme === "dark" ? "light_mode" : "dark_mode";
    document.getElementById("theme-icon").textContent = iconName;
    document.getElementById("rail-theme-icon").textContent = iconName;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#111318" : "#F7F8FA");
  }

  function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    saveState();
    applyTheme();
    showSnackbar(state.theme === "dark" ? "ダークテーマに切り替えました" : "ライトテーマに切り替えました");
  }

  function playTone(freq, offset, dur, gainVal = 0.08) {
    if (!state.soundEnabled) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime + offset;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // ignore
    }
  }

  function playCoinSound() {
    playTone(880, 0, 0.12, 0.09);
    playTone(1318.5, 0.08, 0.22, 0.09);
  }

  function showSnackbar(message) {
    const host = document.getElementById("toast-container");
    host.innerHTML = "";
    const el = document.createElement("div");
    el.className = "snackbar";
    el.textContent = message;
    host.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 2600);
  }

  /* ==================== Domain Helpers ==================== */
  function addBoilPoints(pts) {
    if (pts <= 0) return;
    state.family.boilPoints += pts;
    if (state.family.boilPoints >= state.family.boilTarget && !state.family.boilCelebrated) {
      state.family.boilCelebrated = true;
      setTimeout(() => {
        document.getElementById("celebrate-reward-name").textContent = state.family.boilReward;
        document.getElementById("modal-boil").classList.remove("hidden");
        playCoinSound();
      }, 250);
    }
  }

  function addTransaction(userId, type, icon, title, sub, amount) {
    state.transactions.unshift({
      id: uid("tx"),
      userId,
      type,
      icon,
      title,
      sub,
      amount,
      createdAt: Date.now()
    });
  }

  function countBadgesForUser(userId) {
    const u = state.users[userId];
    if (u.role === "parent") {
      return (
        state.requests.filter((r) => r.status === "pending").length +
        state.cashouts.filter((c) => c.status === "pending").length
      );
    }
    return state.requests.filter((r) => r.fromId === userId && r.status === "negotiating").length;
  }

  function openApplySheet() {
    renderApplySheet();
    document.getElementById("sheet-apply").classList.remove("hidden");
  }

  function openAccountDialog() {
    renderAccountSwitcher();
    document.getElementById("modal-accounts").classList.remove("hidden");
  }

  function openSettingsSheet() {
    document.getElementById("set-family-name").value = state.family.name;
    document.getElementById("set-boil-target").value = String(state.family.boilTarget);
    document.getElementById("set-boil-reward").value = state.family.boilReward;
    document.getElementById("set-interest-rate").value = String(state.family.interestRate);
    document.getElementById("modal-settings").classList.remove("hidden");
  }

  function switchTab(tabId) {
    activeTab = tabId;
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === tabId));
    document.querySelectorAll(".m3-nav-item").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabId));
    document.getElementById("topbar-title").textContent = TAB_TITLES[tabId] || "わかし";
    window.scrollTo({ top: 0, behavior: "smooth" });
    renderAll();
  }

  /* ==================== Render ==================== */
  function syncViewVisibility() {
    const signedIn = Boolean(state.auth && state.auth.signedIn);
    const doneOnb = Boolean(state.onboardingCompleted);
    document.getElementById("landing-view").classList.toggle("hidden", signedIn);
    document.getElementById("onboarding-view").classList.toggle("hidden", !signedIn || doneOnb);
    document.getElementById("app-view").classList.toggle("hidden", !signedIn || !doneOnb);
    if (signedIn && !doneOnb) {
      renderOnboarding();
    }
  }

  function renderOnboarding() {
    const avEl = document.getElementById("onb-avatar");
    if (state.auth.photoURL) {
      avEl.innerHTML = `<img src="${escapeHtml(state.auth.photoURL)}" alt="プロフィール" />`;
    } else {
      avEl.textContent = (state.auth.displayName || "G").slice(0, 1);
    }
    document.getElementById("onb-user-name").textContent = state.auth.displayName || "Googleユーザー";
    document.getElementById("onb-user-email").textContent = state.auth.email || "";

    const nickInput = document.getElementById("onb-nickname");
    if (!nickInput.value && state.auth.displayName) {
      nickInput.value = state.auth.displayName.replace(/（.*）/, "").slice(0, 20);
    }
    const ageInput = document.getElementById("onb-age");
    if (state.auth.age && !ageInput.value) {
      ageInput.value = String(state.auth.age);
    }
    document.getElementById("onb-birthday-hint").textContent = state.auth.age
      ? `Googleアカウントから年齢（${state.auth.age}歳）を読み取りました。学生区分を確認してください。`
      : "年齢と学生区分を入力してください（Googleアカウントで誕生日が非公開の場合は手入力できます）";

    document.querySelectorAll("#onb-student-chips .m3-chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.student === selectedStudentType);
    });
  }

  function renderAll() {
    syncViewVisibility();
    applyTheme();
    renderChrome();
    renderHome();
    renderApplySheet();
    renderReviewTab();
    renderBankTab();
    renderHistoryTab();
  }

  function renderChrome() {
    const user = currentUser();
    const isParent = user.role === "parent";

    document.getElementById("family-name-label").textContent = state.family.name;
    document.getElementById("house-invite-code").textContent = state.family.inviteCode || "WK-4829";
    document.getElementById("sound-icon").textContent = state.soundEnabled ? "volume_up" : "volume_off";

    const signedLabel = document.getElementById("google-signed-in-label");
    if (signedLabel) {
      const profileMeta = [
        state.auth.age ? `${state.auth.age}歳` : "",
        STUDENT_LABELS[state.auth.studentType] || ""
      ]
        .filter(Boolean)
        .join("・");
      signedLabel.textContent = state.auth.email
        ? `${state.auth.email}${profileMeta ? `（${profileMeta}）` : ""}`
        : profileMeta || "ログイン中";
    }

    const avBtn = document.getElementById("btn-account-menu");
    avBtn.classList.toggle("is-parent", isParent);
    const avInner = document.getElementById("current-avatar-initial");
    if (state.auth.mode === "firebase" && state.auth.photoURL) {
      avInner.innerHTML = `<img src="${escapeHtml(state.auth.photoURL)}" alt="Googleプロフィール" />`;
    } else {
      avInner.textContent = user.initial;
    }

    // 他アカウントに未読があるかドット表示
    const anyOtherAlert = Object.keys(state.users).some((id) => id !== user.id && countBadgesForUser(id) > 0);
    document.getElementById("avatar-alert-dot").classList.toggle("hidden", !anyOtherAlert);

    // FAB
    document.getElementById("mobile-fab-label").textContent = isParent ? "募集" : "申請";
    document.getElementById("mobile-fab-icon").textContent = isParent ? "campaign" : "add";
    document.getElementById("rail-fab-icon").textContent = isParent ? "campaign" : "add";

    // ナビバッジ
    const myBadge = countBadgesForUser(user.id);
    document.querySelectorAll("[data-review-badge]").forEach((el) => {
      if (myBadge > 0) {
        el.textContent = String(myBadge);
        el.classList.remove("hidden");
      } else {
        el.classList.add("hidden");
      }
    });
  }

  function deleteFamilyMember(memberId) {
    if (memberId === state.currentUserId) {
      showSnackbar("現在使用中のアカウントは削除できません");
      return;
    }
    const target = state.users[memberId];
    if (!target) return;
    delete state.users[memberId];
    state.requests = state.requests.filter((r) => r.fromId !== memberId);
    state.cashouts = state.cashouts.filter((c) => c.fromId !== memberId);
    state.transactions = state.transactions.filter((tx) => tx.userId !== memberId);
    saveState();
    renderAll();
    renderAccountSwitcher();
    showSnackbar(`${target.name} を削除しました`);
  }

  function renderAccountSwitcher() {
    const listEl = document.getElementById("account-switcher-list");
    listEl.innerHTML = Object.values(state.users)
      .map((u) => {
        const isActive = u.id === state.currentUserId;
        const badge = countBadgesForUser(u.id);
        return `
          <div class="account-row-wrap">
            <button class="account-row ${isActive ? "active" : ""}" data-switch-user="${u.id}">
              <span class="acc-circle ${u.role === "parent" ? "is-parent" : ""}">${escapeHtml(u.initial)}</span>
              <div class="acc-info">
                <div class="acc-name">${escapeHtml(u.name)}</div>
                <div class="acc-role">${escapeHtml(u.roleLabel)}・残高 ${fmt(u.balance)}円</div>
              </div>
              ${badge > 0 ? `<span class="status-tag negotiating">${badge}件</span>` : ""}
              ${isActive ? `<span class="ms">check</span>` : ""}
            </button>
            ${
              isActive
                ? ""
                : `<button type="button" class="m3-icon-btn member-del-btn" data-delete-member="${u.id}" title="${escapeHtml(u.name)}を削除" aria-label="${escapeHtml(u.name)}を削除"><span class="ms">delete</span></button>`
            }
          </div>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-switch-user]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.currentUserId = btn.dataset.switchUser;
        saveState();
        document.getElementById("modal-accounts").classList.add("hidden");
        renderAll();
        showSnackbar(`${currentUser().name}（${currentUser().roleLabel}）に切り替えました`);
      });
    });

    listEl.querySelectorAll("[data-delete-member]").forEach((btn) => {
      btn.addEventListener("click", () => deleteFamilyMember(btn.dataset.deleteMember));
    });
  }

  function renderHome() {
    const user = currentUser();
    const isParent = user.role === "parent";
    const rank = getRank(user.totalEarned);

    document.getElementById("wallet-balance-label").textContent = isParent
      ? `${user.name}・予算メモ`
      : `${user.name}の残高`;
    document.getElementById("card-rank-badge").textContent = isParent ? "管理者" : rank.name;
    document.getElementById("card-balance").textContent = fmt(user.balance);
    document.getElementById("card-savings-pill").textContent = isParent
      ? `家族累計 ${fmt(state.family.boilPoints)}円`
      : `貯金箱 ${fmt(user.savings)}円`;
    document.getElementById("rank-next-remaining").textContent = isParent
      ? `未対応 ${countBadgesForUser("mama")}件`
      : rank.next
      ? `次「${rank.next}」まで ${fmt(rank.nextMin - user.totalEarned)}円`
      : "最高ランク達成";

    // ウォレット内アクション（2ボタンでスッキリ）
    const qa = document.getElementById("quick-actions");
    if (isParent) {
      qa.innerHTML = `
        <button class="m3-btn-filled" data-go="tab-review">
          <span class="ms">task_alt</span><span>承認する</span>
        </button>
        <button class="m3-btn-tonal" data-open-apply="1">
          <span class="ms">add</span><span>クエスト募集</span>
        </button>
      `;
    } else {
      qa.innerHTML = `
        <button class="m3-btn-filled" data-open-apply="1">
          <span class="ms">add</span><span>申請する</span>
        </button>
        <button class="m3-btn-tonal" data-go="tab-bank">
          <span class="ms">payments</span><span>換金・貯金</span>
        </button>
      `;
    }
    qa.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.go)));
    qa.querySelectorAll("[data-open-apply]").forEach((b) => b.addEventListener("click", openApplySheet));

    // アラート（必要なときだけ）
    const alertArea = document.getElementById("home-alert-area");
    const myBadge = countBadgesForUser(user.id);
    if (myBadge > 0) {
      const msg = isParent
        ? `未対応の申請・換金が ${myBadge}件 あります`
        : `ママから金額交渉が ${myBadge}件 届いています`;
      alertArea.innerHTML = `
        <div class="m3-alert-banner" id="alert-jump-review">
          <div class="m3-alert-left">
            <span class="ms">notifications_active</span>
            <span>${msg}</span>
          </div>
          <span class="ms">chevron_right</span>
        </div>
      `;
      document.getElementById("alert-jump-review").addEventListener("click", () => switchTab("tab-review"));
    } else {
      alertArea.innerHTML = "";
    }

    // 沸騰メーター
    const pct = Math.min(100, Math.round((state.family.boilPoints / state.family.boilTarget) * 100));
    document.getElementById("boil-temp-badge").textContent = `${pct}℃`;
    document.getElementById("boil-liquid").style.width = `${Math.max(4, pct)}%`;
    document.getElementById("boil-current-pts").textContent = fmt(state.family.boilPoints);
    document.getElementById("boil-target-pts").textContent = fmt(state.family.boilTarget);
    const remain = Math.max(0, state.family.boilTarget - state.family.boilPoints);
    document.getElementById("boil-remain-text").textContent = remain === 0 ? "沸騰達成" : `あと ${fmt(remain)}円`;
    document.getElementById("boil-reward-text").textContent = `100℃ご褒美：${state.family.boilReward}`;

    // クエストリスト
    document.getElementById("btn-goto-add-quest").classList.toggle("hidden", !isParent);
    const questEl = document.getElementById("home-quest-list");
    if (state.quests.length === 0) {
      questEl.innerHTML = `<div class="list-row"><div class="list-sub">現在募集中のクエストはありません</div></div>`;
    } else {
      questEl.innerHTML = state.quests
        .map(
          (q) => `
          <div class="list-row">
            <div class="list-leading"><span class="ms">${getCatIcon(q.cat)}</span></div>
            <div class="list-body">
              <div class="list-title">${escapeHtml(q.title)}</div>
              <div class="list-sub">+${fmt(q.reward)}円</div>
            </div>
            ${
              isParent
                ? `<button class="m3-text-btn" data-del-quest="${q.id}">削除</button>`
                : `<button class="m3-btn-tonal m3-btn-sm" data-take-quest="${q.id}">申請</button>`
            }
          </div>
        `
        )
        .join("");

      questEl.querySelectorAll("[data-take-quest]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const q = state.quests.find((item) => item.id === btn.dataset.takeQuest);
          if (!q) return;
          activeApplyCat = q.cat;
          openApplySheet();
          document.getElementById("apply-title").value = q.title;
          setApplyAmount(q.reward);
          document.getElementById("apply-note").value = "クエスト完了";
        });
      });

      questEl.querySelectorAll("[data-del-quest]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.quests = state.quests.filter((item) => item.id !== btn.dataset.delQuest);
          saveState();
          renderAll();
          showSnackbar("クエストを削除しました");
        });
      });
    }

    // 最近の動き（3件のみ）
    const recent = state.transactions
      .filter((tx) => (isParent ? true : tx.userId === user.id))
      .slice(0, 3);
    const recentEl = document.getElementById("home-recent-tx");
    if (recent.length === 0) {
      recentEl.innerHTML = `<div class="list-row"><div class="list-sub">まだ履歴がありません</div></div>`;
    } else {
      recentEl.innerHTML = recent.map((tx) => renderTxRow(tx, isParent)).join("");
    }
  }

  function renderTxRow(tx, showOwner) {
    const owner = state.users[tx.userId];
    const prefix = showOwner && owner ? `${escapeHtml(owner.name)}・` : "";
    return `
      <div class="list-row">
        <div class="list-leading"><span class="ms">${escapeHtml(tx.icon || "receipt")}</span></div>
        <div class="list-body">
          <div class="list-title">${escapeHtml(tx.title)}</div>
          <div class="list-sub">${prefix}${escapeHtml(tx.sub)}・${timeAgo(tx.createdAt)}</div>
        </div>
        <div class="list-trailing ${tx.type === "in" ? "plus" : "minus"}">
          ${tx.type === "in" ? "+" : "-"}${fmt(tx.amount)}円
        </div>
      </div>
    `;
  }

  function renderApplySheet() {
    const isParent = currentUser().role === "parent";
    document.getElementById("apply-child-view").classList.toggle("hidden", isParent);
    document.getElementById("apply-parent-view").classList.toggle("hidden", !isParent);
    if (isParent) {
      const bonusSelect = document.getElementById("bonus-target");
      const children = Object.values(state.users).filter((u) => u.id !== currentUser().id);
      bonusSelect.innerHTML =
        children.length === 0
          ? `<option value="">贈る相手の家族がいません</option>`
          : children.map((u) => `<option value="${u.id}">${escapeHtml(u.name)}</option>`).join("");
      return;
    }

    document.querySelectorAll("#apply-cat-tabs .m3-chip").forEach((b) => {
      b.classList.toggle("active", b.dataset.cat === activeApplyCat);
    });

    const isReverse = activeApplyCat === "reverse";
    document.getElementById("apply-amount-label").textContent = isReverse ? "使う金額" : "希望金額";
    document.getElementById("reverse-note").classList.toggle("hidden", !isReverse);
    document.getElementById("btn-submit-apply").textContent = isReverse ? "お願いを送信" : "申請を送信";

    const chipsEl = document.getElementById("template-chips");
    chipsEl.innerHTML = TEMPLATES[activeApplyCat]
      .map((t, i) => `<button type="button" class="tpl-pill" data-tpl-idx="${i}">${escapeHtml(t.title)} (${t.amount}円)</button>`)
      .join("");

    chipsEl.querySelectorAll(".tpl-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tpl = TEMPLATES[activeApplyCat][Number(btn.dataset.tplIdx)];
        document.getElementById("apply-title").value = tpl.title;
        setApplyAmount(tpl.amount);
        document.getElementById("apply-note").value = tpl.note;
      });
    });
  }

  function setApplyAmount(val) {
    const clean = Math.max(10, Math.min(5000, Number(val) || 100));
    document.getElementById("apply-amount").value = String(clean);
    document.getElementById("apply-amount-range").value = String(Math.min(500, clean));
    document.getElementById("apply-amount-live").textContent = `${fmt(clean)}円`;
  }

  function renderReviewTab() {
    const user = currentUser();
    const isParent = user.role === "parent";
    const box = document.getElementById("review-content");

    if (isParent) {
      const pendingReqs = state.requests.filter((r) => r.status === "pending" || r.status === "negotiating");
      const pendingCashouts = state.cashouts.filter((c) => c.status === "pending");

      box.innerHTML = `
        <div class="adaptive-grid">
          <div class="col-main">
            <div class="section-header"><h2>申請（${pendingReqs.length}件）</h2></div>
            ${
              pendingReqs.length === 0
                ? `<div class="empty-box">未対応の申請はありません</div>`
                : pendingReqs.map(renderParentReqCard).join("")
            }
          </div>
          <div class="col-side">
            <div class="section-header"><h2>換金リクエスト（${pendingCashouts.length}件）</h2></div>
            ${
              pendingCashouts.length === 0
                ? `<div class="empty-box">未精算のリクエストはありません</div>`
                : pendingCashouts.map(renderParentCashoutCard).join("")
            }
          </div>
        </div>
      `;
      bindParentReviewEvents(box);
    } else {
      const myReqs = state.requests.filter((r) => r.fromId === user.id);
      const myCashouts = state.cashouts.filter((c) => c.fromId === user.id);

      box.innerHTML = `
        <div class="adaptive-grid">
          <div class="col-main">
            <div class="section-header"><h2>自分の申請（${myReqs.length}件）</h2></div>
            ${
              myReqs.length === 0
                ? `<div class="empty-box">まだ申請がありません</div>`
                : myReqs.map(renderChildReqCard).join("")
            }
          </div>
          <div class="col-side">
            <div class="section-header"><h2>換金リクエスト（${myCashouts.length}件）</h2></div>
            ${
              myCashouts.length === 0
                ? `<div class="empty-box">換金リクエストはありません</div>`
                : myCashouts
                    .map((c) => {
                      const label = c.status === "pending" ? "精算待ち" : c.status === "completed" ? "完了" : "見送り";
                      return `
                        <div class="req-item">
                          <div class="req-top">
                            <div>
                              <div class="req-title">${escapeHtml(c.method)}</div>
                              <div class="req-meta">${timeAgo(c.createdAt)}${c.memo ? `・${escapeHtml(c.memo)}` : ""}</div>
                            </div>
                            <div class="req-amount">${fmt(c.amount)}円</div>
                          </div>
                          <div><span class="status-tag ${c.status === "completed" ? "approved" : ""}">${label}</span></div>
                        </div>
                      `;
                    })
                    .join("")
            }
          </div>
        </div>
      `;
      bindChildReviewEvents(box);
    }
  }

  function renderParentReqCard(r) {
    const sender = state.users[r.fromId];
    const isReverse = r.cat === "reverse";
    const isNeg = r.status === "negotiating";
    return `
      <div class="req-item">
        <div class="req-top">
          <div>
            <div class="req-title">${escapeHtml(r.title)}</div>
            <div class="req-meta">${escapeHtml(sender.name)}・${getCatLabel(r.cat)}・${timeAgo(r.createdAt)}</div>
          </div>
          <div class="req-amount ${isReverse ? "" : "plus"}">${isReverse ? "-" : "+"}${fmt(r.amount)}円</div>
        </div>
        ${r.note ? `<div class="req-note">${escapeHtml(r.note)}</div>` : ""}
        ${r.photo ? `<img src="${r.photo}" class="req-photo-thumb" data-open-photo="${r.id}" alt="添付写真" />` : ""}
        ${
          isNeg && r.negotiation
            ? `<div class="neg-box"><strong>交渉中（${fmt(r.negotiation.proposedAmount)}円）</strong><br />${escapeHtml(r.negotiation.comment)}</div>`
            : `
          <div class="req-btn-row">
            <button class="m3-btn-filled m3-btn-sm" data-approve="${r.id}">${isReverse ? "引き受ける" : "承認"}</button>
            ${
              isReverse
                ? `<button class="m3-btn-outlined m3-btn-sm" data-reject="${r.id}">見送り</button>`
                : `
                  <button class="m3-btn-tonal m3-btn-sm" data-bonus="${r.id}">+50円ボーナス</button>
                  <button class="m3-btn-outlined m3-btn-sm" data-negotiate="${r.id}">交渉</button>
                  <button class="m3-text-btn" data-reject="${r.id}">見送り</button>
                `
            }
          </div>
        `
        }
      </div>
    `;
  }

  function renderParentCashoutCard(c) {
    const sender = state.users[c.fromId];
    return `
      <div class="req-item">
        <div class="req-top">
          <div>
            <div class="req-title">${escapeHtml(c.method)}で精算</div>
            <div class="req-meta">${escapeHtml(sender.name)}・残高 ${fmt(sender.balance)}円・${timeAgo(c.createdAt)}</div>
          </div>
          <div class="req-amount">${fmt(c.amount)}円</div>
        </div>
        ${c.memo ? `<div class="req-note">${escapeHtml(c.memo)}</div>` : ""}
        <div class="req-btn-row">
          <button class="m3-btn-filled m3-btn-sm" data-complete-cashout="${c.id}">精算完了</button>
          <button class="m3-btn-outlined m3-btn-sm" data-reject-cashout="${c.id}">見送り</button>
        </div>
      </div>
    `;
  }

  function renderChildReqCard(r) {
    const statusLabel = { pending: "確認待ち", negotiating: "交渉あり", approved: "承認済み", rejected: "見送り" }[r.status] || "";
    const isReverse = r.cat === "reverse";
    return `
      <div class="req-item">
        <div class="req-top">
          <div>
            <div class="req-title">${escapeHtml(r.title)}</div>
            <div class="req-meta">${getCatLabel(r.cat)}・${timeAgo(r.createdAt)}</div>
          </div>
          <div class="req-amount ${isReverse ? "" : "plus"}">${isReverse ? "-" : "+"}${fmt(r.finalAmount ?? r.amount)}円</div>
        </div>
        <div><span class="status-tag ${r.status}">${statusLabel}</span></div>
        ${r.note ? `<div class="req-note">${escapeHtml(r.note)}</div>` : ""}
        ${r.photo ? `<img src="${r.photo}" class="req-photo-thumb" data-open-photo="${r.id}" alt="添付写真" />` : ""}
        ${
          r.status === "negotiating" && r.negotiation
            ? `
            <div class="neg-box">
              <strong>ママからの提案：${fmt(r.negotiation.proposedAmount)}円</strong><br />
              ${escapeHtml(r.negotiation.comment)}
            </div>
            <div class="req-btn-row">
              <button class="m3-btn-filled m3-btn-sm" data-accept-neg="${r.id}">${fmt(r.negotiation.proposedAmount)}円で同意</button>
              <button class="m3-btn-outlined m3-btn-sm" data-counter-neg="${r.id}">再アピール</button>
            </div>
          `
            : ""
        }
      </div>
    `;
  }

  function approveRequest(reqId, bonus = 0) {
    const req = state.requests.find((r) => r.id === reqId);
    if (!req) return;
    const child = state.users[req.fromId];
    const parent = state.users.mama;

    if (req.cat === "reverse") {
      if (child.balance < req.amount) {
        showSnackbar(`${child.name}の残高が不足しています`);
        return;
      }
      child.balance -= req.amount;
      parent.balance += req.amount;
      req.status = "approved";
      req.finalAmount = req.amount;
      addTransaction(child.id, "out", "volunteer_activism", req.title, "親へのお願い承認", req.amount);
      addTransaction(parent.id, "in", "volunteer_activism", `${child.name}のお願い`, req.title, req.amount);
      playCoinSound();
      showSnackbar(`${child.name}のお願いを引き受けました`);
    } else {
      const total = req.amount + bonus;
      child.balance += total;
      child.totalEarned += total;
      req.status = "approved";
      req.finalAmount = total;
      addTransaction(
        child.id,
        "in",
        getCatIcon(req.cat),
        req.title,
        bonus > 0 ? `ママ承認・ボーナス+${bonus}円` : "ママ承認",
        total
      );
      addBoilPoints(total);
      playCoinSound();
      showSnackbar(`${child.name}に +${fmt(total)}円 付与しました`);
    }
    saveState();
    renderAll();
  }

  function bindParentReviewEvents(box) {
    box.querySelectorAll("[data-approve]").forEach((b) => b.addEventListener("click", () => approveRequest(b.dataset.approve, 0)));
    box.querySelectorAll("[data-bonus]").forEach((b) => b.addEventListener("click", () => approveRequest(b.dataset.bonus, 50)));
    box.querySelectorAll("[data-reject]").forEach((b) =>
      b.addEventListener("click", () => {
        const req = state.requests.find((r) => r.id === b.dataset.reject);
        if (!req) return;
        req.status = "rejected";
        saveState();
        renderAll();
        showSnackbar("見送りにしました");
      })
    );
    box.querySelectorAll("[data-negotiate]").forEach((b) =>
      b.addEventListener("click", () => openNegotiateModal(b.dataset.negotiate, "parent"))
    );
    box.querySelectorAll("[data-complete-cashout]").forEach((b) =>
      b.addEventListener("click", () => {
        const co = state.cashouts.find((c) => c.id === b.dataset.completeCashout);
        if (!co) return;
        const child = state.users[co.fromId];
        if (child.balance < co.amount) {
          showSnackbar(`${child.name}の残高が不足しています`);
          return;
        }
        child.balance -= co.amount;
        co.status = "completed";
        addTransaction(child.id, "out", "payments", `換金完了（${co.method}）`, co.memo || "精算済み", co.amount);
        saveState();
        playCoinSound();
        renderAll();
        showSnackbar(`${child.name}への ${fmt(co.amount)}円 精算を完了しました`);
      })
    );
    box.querySelectorAll("[data-reject-cashout]").forEach((b) =>
      b.addEventListener("click", () => {
        const co = state.cashouts.find((c) => c.id === b.dataset.rejectCashout);
        if (!co) return;
        co.status = "rejected";
        saveState();
        renderAll();
        showSnackbar("換金リクエストを見送りました");
      })
    );
    bindPhotoZoom(box);
  }

  function bindChildReviewEvents(box) {
    box.querySelectorAll("[data-accept-neg]").forEach((b) =>
      b.addEventListener("click", () => {
        const req = state.requests.find((r) => r.id === b.dataset.acceptNeg);
        if (!req || !req.negotiation) return;
        const agreed = req.negotiation.proposedAmount;
        const child = state.users[req.fromId];
        child.balance += agreed;
        child.totalEarned += agreed;
        req.status = "approved";
        req.finalAmount = agreed;
        addTransaction(child.id, "in", getCatIcon(req.cat), req.title, "交渉成立", agreed);
        addBoilPoints(agreed);
        saveState();
        playCoinSound();
        renderAll();
        showSnackbar(`交渉成立！+${fmt(agreed)}円 受け取りました`);
      })
    );
    box.querySelectorAll("[data-counter-neg]").forEach((b) =>
      b.addEventListener("click", () => openNegotiateModal(b.dataset.counterNeg, "child"))
    );
    bindPhotoZoom(box);
  }

  function bindPhotoZoom(container) {
    container.querySelectorAll("[data-open-photo]").forEach((img) => {
      img.addEventListener("click", () => {
        const req = state.requests.find((r) => r.id === img.dataset.openPhoto);
        if (!req || !req.photo) return;
        document.getElementById("modal-photo-img").src = req.photo;
        document.getElementById("modal-photo").classList.remove("hidden");
      });
    });
  }

  let negotiateMode = "parent";
  function openNegotiateModal(reqId, mode) {
    const req = state.requests.find((r) => r.id === reqId);
    if (!req) return;
    negotiateMode = mode;
    document.getElementById("neg-req-id").value = req.id;
    document.getElementById("neg-modal-title").textContent = mode === "parent" ? "金額の交渉" : "再アピール";
    document.getElementById("neg-modal-desc").textContent =
      mode === "parent"
        ? `「${req.title}」（希望 ${fmt(req.amount)}円）に別条件を提案します`
        : "追加で頑張ったことや希望額をもう一度伝えます";
    document.getElementById("neg-amount").value = String(mode === "parent" ? Math.max(10, req.amount - 20) : req.amount);
    document.getElementById("neg-comment").value = "";
    document.getElementById("modal-negotiate").classList.remove("hidden");
  }

  function renderBankTab() {
    const user = currentUser();
    const isParent = user.role === "parent";
    const rate = state.family.interestRate;
    const nextInt = user.savings > 0 ? Math.max(1, Math.ceil((user.savings * rate) / 100)) : 0;

    document.getElementById("bank-rate-label").textContent = `${rate}%`;
    document.getElementById("bank-next-interest").textContent = `+${fmt(nextInt)}円`;
    document.getElementById("vault-balance").textContent = `${fmt(user.savings)}円`;
    document.getElementById("vault-wallet-balance").textContent = `${fmt(user.balance)}円`;

    document.getElementById("cashout-card").classList.toggle("hidden", isParent);
    document.getElementById("parent-bank-note").classList.toggle("hidden", !isParent);

    const select = document.getElementById("transfer-to");
    const others = Object.values(state.users).filter((u) => u.id !== user.id);
    select.innerHTML =
      others.length === 0
        ? `<option value="">他の家族メンバーがいません</option>`
        : others.map((u) => `<option value="${u.id}">${escapeHtml(u.name)}</option>`).join("");
  }

  function renderHistoryTab() {
    const user = currentUser();
    const ranked = Object.values(state.users).sort((a, b) => b.totalEarned - a.totalEarned);

    const rankEl = document.getElementById("family-rank-list");
    rankEl.innerHTML = ranked
      .map((u, idx) => {
        const r = getRank(u.totalEarned);
        const isMe = u.id === state.currentUserId;
        return `
          <div class="list-row">
            <div class="list-leading ${idx === 0 ? "accent" : ""}">${idx + 1}</div>
            <div class="list-body">
              <div class="list-title">${escapeHtml(u.name)}${isMe ? "（あなた）" : ""}</div>
              <div class="list-sub">${r.name}</div>
            </div>
            <div class="list-trailing">${fmt(u.totalEarned)}円</div>
            ${
              isMe
                ? ""
                : `<button type="button" class="m3-icon-btn member-del-btn" data-delete-member="${u.id}" title="${escapeHtml(u.name)}を削除" aria-label="${escapeHtml(u.name)}を削除"><span class="ms">delete</span></button>`
            }
          </div>
        `;
      })
      .join("");

    rankEl.querySelectorAll("[data-delete-member]").forEach((btn) => {
      btn.addEventListener("click", () => deleteFamilyMember(btn.dataset.deleteMember));
    });

    document.querySelectorAll("#history-filters .m3-chip").forEach((b) => {
      b.classList.toggle("active", b.dataset.filter === activeHistoryFilter);
    });

    const list = state.transactions.filter((tx) => {
      const ownerOk = user.role === "parent" ? true : tx.userId === user.id;
      const typeOk = activeHistoryFilter === "all" ? true : tx.type === activeHistoryFilter;
      return ownerOk && typeOk;
    });

    const txEl = document.getElementById("tx-list");
    txEl.innerHTML =
      list.length === 0
        ? `<div class="list-row"><div class="list-sub">取引履歴がありません</div></div>`
        : list.slice(0, 30).map((tx) => renderTxRow(tx, user.role === "parent")).join("");
  }

  function handlePhotoFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 480 / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        pendingPhotoDataUrl = canvas.toDataURL("image/jpeg", 0.72);
        document.getElementById("apply-photo-preview").src = pendingPhotoDataUrl;
        document.getElementById("apply-photo-preview-wrap").classList.remove("hidden");
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  /* ==================== Google Auth & Onboarding ==================== */
  function guessStudentTypeFromAge(age) {
    if (!age) return "junior";
    if (age <= 12) return "elementary";
    if (age <= 15) return "junior";
    if (age <= 18) return "high";
    if (age <= 22) return "univ";
    return "parent";
  }

  async function tryFetchGoogleAge(accessToken) {
    if (!accessToken) return null;
    try {
      const res = await fetch("https://people.googleapis.com/v1/people/me?personFields=birthdays", {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!res.ok) return null;
      const data = await res.json();
      const bday = (data.birthdays || []).find((b) => b.date && b.date.year);
      if (!bday) return null;
      const now = new Date();
      let age = now.getFullYear() - bday.date.year;
      const m = (bday.date.month || 1) - 1;
      const d = bday.date.day || 1;
      if (now.getMonth() < m || (now.getMonth() === m && now.getDate() < d)) age -= 1;
      return age >= 4 && age <= 100 ? age : null;
    } catch {
      return null;
    }
  }

  function generateInviteCode() {
    return `WK-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  function applyOnboardingProfileToCurrentUser(nickname, age, studentType) {
    const isParent = studentType === "parent";
    const preferredId = isParent ? "mama" : "ren";
    const targetId = state.users[preferredId] ? preferredId : state.currentUserId;
    state.currentUserId = targetId;
    const u = state.users[targetId];
    u.name = nickname;
    u.initial = nickname.slice(0, 1);
    u.role = isParent ? "parent" : "child";
    u.roleLabel = `${STUDENT_LABELS[studentType] || ""}${age ? `・${age}歳` : ""}`;
    state.auth.age = age;
    state.auth.studentType = studentType;
    state.auth.displayName = nickname;
    selectedStudentType = studentType;
  }

  function initFirebaseAuthIfConfigured() {
    const cfg = window.WAKASHI_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || !window.firebase) return;
    try {
      if (!window.firebase.apps.length) {
        window.firebase.initializeApp(cfg);
      }
      firebaseAuth = window.firebase.auth();
      firebaseAuth.onAuthStateChanged((fbUser) => {
        if (fbUser) {
          state.auth = {
            ...state.auth,
            signedIn: true,
            mode: "firebase",
            email: fbUser.email || "",
            displayName: fbUser.displayName || state.auth.displayName || "Googleユーザー",
            photoURL: fbUser.photoURL || ""
          };
          saveState();
          renderAll();
        }
      });
    } catch {
      firebaseAuth = null;
    }
  }

  async function startGoogleLogin() {
    if (firebaseAuth) {
      let result = null;
      try {
        const provider = new window.firebase.auth.GoogleAuthProvider();
        provider.addScope("https://www.googleapis.com/auth/user.birthday.read");
        result = await firebaseAuth.signInWithPopup(provider);
      } catch (err) {
        // 誕生日スコープで拒否・未承認の場合は標準Googleログインで自動リトライ
        try {
          const fallbackProvider = new window.firebase.auth.GoogleAuthProvider();
          result = await firebaseAuth.signInWithPopup(fallbackProvider);
        } catch {
          showSnackbar("Googleログインがキャンセルされました");
          return;
        }
      }
      if (result && result.user) {
        const token = result.credential && result.credential.accessToken;
        const age = await tryFetchGoogleAge(token);
        const guessed = guessStudentTypeFromAge(age);
        selectedStudentType = guessed;
        state.auth = {
          signedIn: true,
          mode: "firebase",
          email: result.user.email || "",
          displayName: result.user.displayName || "Googleユーザー",
          photoURL: result.user.photoURL || "",
          age,
          studentType: guessed
        };
        saveState();
        renderAll();
        showSnackbar("Googleアカウントでログインしました");
      }
      return;
    }
    document.getElementById("modal-google-demo").classList.remove("hidden");
  }

  async function logoutUser() {
    if (firebaseAuth && state.auth.mode === "firebase") {
      try {
        await firebaseAuth.signOut();
      } catch {
        // ignore
      }
    }
    state.auth = { signedIn: false, mode: "none", email: "", displayName: "", photoURL: "", age: null, studentType: "junior" };
    state.onboardingCompleted = false;
    saveState();
    document.getElementById("modal-accounts").classList.add("hidden");
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
    showSnackbar("ログアウトしました");
  }

  function updateLpSlide(nextIdx) {
    const slides = document.querySelectorAll(".lp-slide");
    if (!slides.length) return;
    lpSlideIdx = (nextIdx + slides.length) % slides.length;
    slides.forEach((el, idx) => el.classList.toggle("active", idx === lpSlideIdx));
  }

  function startLpAutoSlide() {
    if (lpTimer) clearInterval(lpTimer);
    lpTimer = setInterval(() => {
      if (lpAutoPlay && !state.auth.signedIn) updateLpSlide(lpSlideIdx + 1);
    }, 4800);
  }

  /* ==================== Events ==================== */
  function initEvents() {
    // Googleログインボタン（LP内のすべて）
    document.querySelectorAll("[data-google-login]").forEach((btn) => {
      btn.addEventListener("click", startGoogleLogin);
    });

    // オンボーディング：学生区分チップ選択
    document.querySelectorAll("#onb-student-chips .m3-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        selectedStudentType = chip.dataset.student;
        document.querySelectorAll("#onb-student-chips .m3-chip").forEach((c) => {
          c.classList.toggle("active", c.dataset.student === selectedStudentType);
        });
      });
    });

    // オンボーディング：家を作る
    document.getElementById("create-house-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const nickname = document.getElementById("onb-nickname").value.trim() || state.auth.displayName || "ユーザー";
      const age = Number(document.getElementById("onb-age").value) || null;
      const houseName = document.getElementById("create-house-name").value.trim();
      if (!age) return showSnackbar("年齢を入力してください");
      if (!houseName) return showSnackbar("家の名前を入力してください");

      state.family.name = houseName;
      state.family.inviteCode = generateInviteCode();
      applyOnboardingProfileToCurrentUser(nickname, age, selectedStudentType);
      state.onboardingCompleted = true;
      saveState();
      renderAll();
      window.scrollTo({ top: 0 });
      showSnackbar(`「${houseName}」を作成しました！招待コード：${state.family.inviteCode}`);
    });

    // オンボーディング：家に入る
    document.getElementById("join-house-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const nickname = document.getElementById("onb-nickname").value.trim() || state.auth.displayName || "ユーザー";
      const age = Number(document.getElementById("onb-age").value) || null;
      const code = document.getElementById("join-house-code").value.trim().toUpperCase();
      if (!age) return showSnackbar("年齢を入力してください");
      if (!code) return showSnackbar("招待コードを入力してください");

      state.family.inviteCode = code;
      applyOnboardingProfileToCurrentUser(nickname, age, selectedStudentType);
      state.onboardingCompleted = true;
      saveState();
      renderAll();
      window.scrollTo({ top: 0 });
      showSnackbar(`招待コード ${code} の家に入りました！`);
    });

    // オンボーディングのログアウト & アカウントメニューからの再設定・招待コードコピー
    document.getElementById("btn-onb-logout").addEventListener("click", logoutUser);
    document.getElementById("btn-back-to-onboarding").addEventListener("click", () => {
      state.onboardingCompleted = false;
      saveState();
      document.getElementById("modal-accounts").classList.add("hidden");
      renderAll();
      window.scrollTo({ top: 0 });
    });
    document.getElementById("btn-copy-code").addEventListener("click", () => {
      const code = state.family.inviteCode || "WK-4829";
      if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
      showSnackbar(`招待コード ${code} をコピーしました`);
    });

    // デモ用Googleアカウント選択
    document.querySelectorAll("[data-demo-google]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const uidKey = btn.dataset.demoGoogle;
        state.currentUserId = uidKey;
        const guessed = uidKey === "mama" ? "parent" : "junior";
        selectedStudentType = guessed;
        state.auth = {
          signedIn: true,
          mode: "demo",
          email: btn.dataset.email || "",
          displayName: btn.dataset.name || "",
          photoURL: "",
          age: uidKey === "mama" ? 42 : 14,
          studentType: guessed
        };
        state.onboardingCompleted = false;
        saveState();
        document.getElementById("modal-google-demo").classList.add("hidden");
        renderAll();
        window.scrollTo({ top: 0 });
      });
    });

    // ログアウト
    document.getElementById("btn-logout").addEventListener("click", logoutUser);

    // LP スライダー操作
    document.getElementById("lp-slide-prev").addEventListener("click", () => updateLpSlide(lpSlideIdx - 1));
    document.getElementById("lp-slide-next").addEventListener("click", () => updateLpSlide(lpSlideIdx + 1));
    document.getElementById("lp-slide-toggle").addEventListener("click", () => {
      lpAutoPlay = !lpAutoPlay;
      document.getElementById("lp-slide-toggle-icon").textContent = lpAutoPlay ? "pause" : "play_arrow";
    });

    document.querySelectorAll(".m3-nav-item").forEach((b) => {
      b.addEventListener("click", () => switchTab(b.dataset.tab));
    });

    document.getElementById("btn-account-menu").addEventListener("click", openAccountDialog);
    document.getElementById("mobile-fab-btn").addEventListener("click", openApplySheet);
    document.getElementById("rail-fab-btn").addEventListener("click", openApplySheet);
    document.getElementById("btn-goto-add-quest").addEventListener("click", openApplySheet);
    document.getElementById("btn-see-all-rank").addEventListener("click", () => switchTab("tab-history"));

    document.getElementById("btn-theme").addEventListener("click", toggleTheme);
    document.getElementById("rail-btn-theme").addEventListener("click", toggleTheme);
    document.getElementById("btn-settings").addEventListener("click", openSettingsSheet);
    document.getElementById("rail-btn-settings").addEventListener("click", openSettingsSheet);

    document.getElementById("btn-sound").addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      saveState();
      renderChrome();
      showSnackbar(state.soundEnabled ? "効果音 ON" : "効果音 OFF");
    });

    document.querySelectorAll("#apply-cat-tabs .m3-chip").forEach((b) => {
      b.addEventListener("click", () => {
        activeApplyCat = b.dataset.cat;
        renderApplySheet();
      });
    });

    const rangeEl = document.getElementById("apply-amount-range");
    const numEl = document.getElementById("apply-amount");
    rangeEl.addEventListener("input", () => setApplyAmount(rangeEl.value));
    numEl.addEventListener("input", () => {
      const v = Number(numEl.value) || 0;
      document.getElementById("apply-amount-live").textContent = `${fmt(v)}円`;
      rangeEl.value = String(Math.min(500, Math.max(10, v)));
    });

    document.getElementById("apply-photo").addEventListener("change", (e) => handlePhotoFile(e.target.files[0]));
    document.getElementById("btn-remove-photo").addEventListener("click", () => {
      pendingPhotoDataUrl = null;
      document.getElementById("apply-photo").value = "";
      document.getElementById("apply-photo-preview-wrap").classList.add("hidden");
    });

    document.getElementById("apply-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const user = currentUser();
      const title = document.getElementById("apply-title").value.trim();
      const amount = Math.max(10, Math.round(Number(document.getElementById("apply-amount").value)));
      const note = document.getElementById("apply-note").value.trim();
      if (!title) return;

      if (activeApplyCat === "reverse" && user.balance < amount) {
        showSnackbar("残高が足りません");
        return;
      }

      state.requests.unshift({
        id: uid("req"),
        fromId: user.id,
        cat: activeApplyCat,
        title,
        amount,
        note,
        photo: pendingPhotoDataUrl,
        status: "pending",
        negotiation: null,
        createdAt: Date.now()
      });

      document.getElementById("apply-form").reset();
      setApplyAmount(100);
      pendingPhotoDataUrl = null;
      document.getElementById("apply-photo-preview-wrap").classList.add("hidden");
      document.getElementById("sheet-apply").classList.add("hidden");
      saveState();
      switchTab("tab-review");
      showSnackbar("申請を送信しました（右上のアバターからママに切替できます）");
    });

    document.getElementById("quest-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const cat = document.getElementById("quest-cat").value;
      const title = document.getElementById("quest-title").value.trim();
      const reward = Math.max(10, Math.round(Number(document.getElementById("quest-reward").value)));
      if (!title) return;
      state.quests.unshift({ id: uid("q"), cat, title, reward });
      document.getElementById("quest-form").reset();
      document.getElementById("quest-reward").value = "100";
      document.getElementById("sheet-apply").classList.add("hidden");
      saveState();
      switchTab("tab-home");
      showSnackbar("クエストを募集しました");
    });

    document.getElementById("bonus-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const child = state.users[document.getElementById("bonus-target").value];
      const amount = Math.max(10, Math.round(Number(document.getElementById("bonus-amount").value)));
      const memo = document.getElementById("bonus-memo").value.trim();
      if (!child) return;

      child.balance += amount;
      child.totalEarned += amount;
      addTransaction(child.id, "in", "card_giftcard", "サプライズボーナス", memo, amount);
      addBoilPoints(amount);
      document.getElementById("bonus-form").reset();
      document.getElementById("bonus-amount").value = "100";
      document.getElementById("sheet-apply").classList.add("hidden");
      saveState();
      playCoinSound();
      renderAll();
      showSnackbar(`${child.name}に ${fmt(amount)}円 贈りました`);
    });

    document.getElementById("negotiate-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const req = state.requests.find((r) => r.id === document.getElementById("neg-req-id").value);
      const amount = Math.max(10, Math.round(Number(document.getElementById("neg-amount").value)));
      const comment = document.getElementById("neg-comment").value.trim();
      if (!req) return;

      if (negotiateMode === "parent") {
        req.status = "negotiating";
        req.negotiation = { by: "mama", proposedAmount: amount, comment };
        showSnackbar("交渉メッセージを送信しました");
      } else {
        req.status = "pending";
        req.amount = amount;
        req.note = `【再アピール】${comment}`;
        req.negotiation = null;
        showSnackbar("再アピールを送信しました");
      }
      document.getElementById("modal-negotiate").classList.add("hidden");
      saveState();
      renderAll();
    });

    document.getElementById("btn-vault-deposit").addEventListener("click", () => {
      const u = currentUser();
      const amt = Math.max(10, Math.round(Number(document.getElementById("vault-amount").value)));
      if (u.balance < amt) return showSnackbar("お財布の残高が不足しています");
      u.balance -= amt;
      u.savings += amt;
      addTransaction(u.id, "out", "savings", "貯金箱へ預け入れ", `月利${state.family.interestRate}%`, amt);
      saveState();
      playCoinSound();
      renderAll();
      showSnackbar(`${fmt(amt)}円を貯金箱に預けました`);
    });

    document.getElementById("btn-vault-withdraw").addEventListener("click", () => {
      const u = currentUser();
      const amt = Math.max(10, Math.round(Number(document.getElementById("vault-amount").value)));
      if (u.savings < amt) return showSnackbar("貯金箱の残高が不足しています");
      u.savings -= amt;
      u.balance += amt;
      addTransaction(u.id, "in", "savings", "貯金箱から引き出し", "お財布へ移動", amt);
      saveState();
      renderAll();
      showSnackbar(`${fmt(amt)}円をお財布に戻しました`);
    });

    document.getElementById("btn-sim-interest").addEventListener("click", () => {
      const u = currentUser();
      if (u.savings <= 0) return showSnackbar("まずは貯金箱に預けてみてください");
      const interest = Math.max(1, Math.ceil((u.savings * state.family.interestRate) / 100));
      u.savings += interest;
      u.totalEarned += interest;
      addTransaction(u.id, "in", "trending_up", "貯金箱の利息", `月利${state.family.interestRate}%`, interest);
      saveState();
      playCoinSound();
      renderAll();
      showSnackbar(`1ヶ月経過：利息 +${fmt(interest)}円 がつきました`);
    });

    document.querySelectorAll("#cashout-methods .m3-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#cashout-methods .m3-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        const radio = chip.querySelector("input[type='radio']");
        if (radio) radio.checked = true;
      });
    });

    document.getElementById("cashout-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const u = currentUser();
      const amount = Math.max(50, Math.round(Number(document.getElementById("cashout-amount").value)));
      const memo = document.getElementById("cashout-memo").value.trim();
      const checked = document.querySelector("input[name='cashoutMethod']:checked");
      const method = checked ? checked.value : "PayPay";
      if (u.balance < amount) return showSnackbar("お財布の残高が不足しています");

      state.cashouts.unshift({ id: uid("co"), fromId: u.id, method, amount, memo, status: "pending", createdAt: Date.now() });
      document.getElementById("cashout-memo").value = "";
      saveState();
      renderAll();
      showSnackbar(`${fmt(amount)}円（${method}）の換金をリクエストしました`);
    });

    document.getElementById("transfer-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const sender = currentUser();
      const target = state.users[document.getElementById("transfer-to").value];
      const amount = Math.max(10, Math.round(Number(document.getElementById("transfer-amount").value)));
      const memo = document.getElementById("transfer-memo").value.trim();
      if (!target) return;
      if (sender.balance < amount) return showSnackbar("残高が不足しています");

      sender.balance -= amount;
      target.balance += amount;
      addTransaction(sender.id, "out", "swap_horiz", `${target.name}へ送金`, memo, amount);
      addTransaction(target.id, "in", "swap_horiz", `${sender.name}から受取`, memo, amount);
      document.getElementById("transfer-memo").value = "";
      saveState();
      playCoinSound();
      renderAll();
      showSnackbar(`${target.name}に ${fmt(amount)}円 送金しました`);
    });

    document.querySelectorAll("#history-filters .m3-chip").forEach((b) => {
      b.addEventListener("click", () => {
        activeHistoryFilter = b.dataset.filter;
        renderHistoryTab();
      });
    });

    document.getElementById("btn-reset-boil").addEventListener("click", () => {
      state.family.boilPoints = 0;
      state.family.boilCelebrated = false;
      document.getElementById("modal-boil").classList.add("hidden");
      saveState();
      renderAll();
      showSnackbar("次の沸騰チャレンジを開始しました");
    });

    document.getElementById("settings-form").addEventListener("submit", (e) => {
      e.preventDefault();
      state.family.name = document.getElementById("set-family-name").value.trim() || "ワダ家";
      state.family.boilTarget = Math.max(300, Number(document.getElementById("set-boil-target").value) || 2000);
      state.family.boilReward = document.getElementById("set-boil-reward").value.trim() || "家族でお祝い";
      state.family.interestRate = Math.max(1, Math.min(30, Number(document.getElementById("set-interest-rate").value) || 5));
      document.getElementById("modal-settings").classList.add("hidden");
      saveState();
      renderAll();
      showSnackbar("設定を保存しました");
    });

    document.getElementById("btn-reset-demo").addEventListener("click", () => {
      state = createDefaultState();
      saveState();
      document.getElementById("modal-settings").classList.add("hidden");
      switchTab("tab-home");
      showSnackbar("デモデータを初期化しました");
    });

    document.querySelectorAll("[data-close]").forEach((b) => {
      b.addEventListener("click", () => document.getElementById(b.dataset.close).classList.add("hidden"));
    });

    document.querySelectorAll(".sheet-backdrop, .modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop && backdrop.id !== "modal-boil") backdrop.classList.add("hidden");
      });
    });
  }

  initFirebaseAuthIfConfigured();
  initEvents();
  startLpAutoSlide();
  renderAll();
})();
