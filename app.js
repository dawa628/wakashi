(() => {
  "use strict";

  const THEME_STORAGE_KEY = "wakashi_theme_v9";
  const SOUND_STORAGE_KEY = "wakashi_sound_v9";
  const NOTIFY_STORAGE_KEY = "wakashi_notify_v14";

  const TAB_TITLES = {
    "tab-home": "わかし",
    "tab-review": "リスト",
    "tab-plan": "家の計画表",
    "tab-kakeibo": "家計簿",
    "tab-history": "通帳"
  };

  const STUDENT_LABELS = {
    elementary: "小学生",
    junior: "中学生",
    high: "高校生",
    univ: "大学生・専門",
    parent: "親・大人"
  };

  const PROFILE_OPTIONS = {
    student: [
      { value: "幼稚園・保育園", type: "elementary" },
      { value: "小学生", type: "elementary" },
      { value: "中学生", type: "junior" },
      { value: "高校生", type: "high" },
      { value: "専門学校生", type: "univ" },
      { value: "大学生・大学院生", type: "univ" },
      { value: "__other__", label: "その他（自由入力）", type: "junior" }
    ],
    adult: [
      { value: "会社員", type: "parent" },
      { value: "公務員", type: "parent" },
      { value: "パート・アルバイト", type: "parent" },
      { value: "自営業・フリーランス", type: "parent" },
      { value: "専業主婦・主夫", type: "parent" },
      { value: "__other__", label: "その他（自由入力）", type: "parent" }
    ]
  };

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

  function createEmptyState() {
    return {
      currentUserId: "",
      soundEnabled: localStorage.getItem(SOUND_STORAGE_KEY) !== "false",
      notifyEnabled: localStorage.getItem(NOTIFY_STORAGE_KEY) === "true",
      theme: localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light",
      auth: {
        signedIn: false,
        uid: "",
        email: "",
        displayName: "",
        photoURL: "",
        birthday: "",
        age: null,
        studentType: "junior",
        occupation: "中学生"
      },
      onboardingCompleted: false,
      family: {
        name: "",
        inviteCode: "",
        ownerUid: ""
      },
      memberUids: [],
      users: {},
      quests: [],
      plans: [],
      sharedKakeiboNotes: [],
      requests: [],
      cashouts: [],
      transactions: []
    };
  }

  let state = createEmptyState();
  let activeTab = "tab-home";
  let activeApplyCat = "chore";
  let activeHistoryFilter = "all";
  let selectedStudentType = "junior";
  let onbGroup = "student";
  let setGroup = "student";
  let onboardingStep = "1";
  let pendingPhotoDataUrl = null;
  let pendingQuestId = null;
  let pendingConfirmDeleteAction = null;

  /* ==================== 初回ログイン：スポットライト＆矢印つき使い方ツアー ==================== */
  const TUTORIAL_SLIDES = [
    {
      selector: "#wallet-card",
      tab: "tab-home",
      icon: "photo_camera",
      title: "① 完全無料！お金をもらう・預けるを写真で管理",
      desc: "お手伝いで貯まったお金は「おうち口座」に入ります！\n「親からお金をもらう」ときも「親にお金を預ける」ときも、親子で証拠写真📷を撮って安心管理できます。"
    },
    {
      selector: "#home-hub-grid",
      tab: "tab-home",
      icon: "dashboard",
      title: "② 5つの機能がひと目で連携",
      desc: "リスト・次の計画・家計簿・財布の現金がホームにまとまっています。\nカードをタップするだけで各タブへすぐ移動できます！"
    },
    {
      selector: "#home-quest-list",
      tab: "tab-home",
      icon: "checklist",
      title: "③ お手伝い一覧",
      desc: "親が出したお手伝いがここに並びます。\n子どもは「お手伝いを受ける」→ 終わったら「完了を報告」を押して提出します！"
    },
    {
      selector: '[data-tab="tab-review"]',
      tab: "tab-home",
      icon: "task_alt",
      title: "④ リスト（承認＆証拠写真の現金窓口）",
      desc: "お手伝いの承認や、「置きました📷 → 受け取りました📷」の写真つき現金やり取り（もらう・預ける両方）はここで進めます！"
    },
    {
      selector: '[data-tab="tab-plan"]',
      tab: "tab-home",
      icon: "calendar_month",
      title: "⑤ 家の計画表 ⇔ 家計簿",
      desc: "旅行やイベントの日程・予算・スケジュールカードを作成！\n「家計簿で開く」で予算管理と連動し、共有範囲も自由に選べます。"
    },
    {
      selector: '[data-tab="tab-history"]',
      tab: "tab-home",
      icon: "receipt_long",
      title: "⑥ W通帳（おうち口座＋財布の現金＋証拠写真）",
      desc: "「おうち口座」と「財布の現金」を分けて管理でき、通帳の履歴からもいつでも証拠写真📷を見返せます！"
    }
  ];
  let tutorialIndex = 0;

  function tutorialSeenKey() {
    return `wakashi_tutorial_seen_${state.auth.uid || "default"}`;
  }

  function findVisibleTourTarget(selector) {
    if (!selector) return null;
    const nodes = document.querySelectorAll(selector);
    for (const el of nodes) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) return el;
    }
    return null;
  }

  function positionTourOverlay() {
    const overlay = document.getElementById("modal-tutorial");
    if (!overlay || overlay.classList.contains("hidden")) return;

    const slide = TUTORIAL_SLIDES[tutorialIndex] || TUTORIAL_SLIDES[0];
    const spot = document.getElementById("tour-spotlight");
    const tip = document.getElementById("tour-tooltip");
    const arrow = document.getElementById("tour-arrow");
    const target = findVisibleTourTarget(slide.selector);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const tipW = tip.offsetWidth || Math.min(340, vw - 28);
    const tipH = tip.offsetHeight || 220;

    if (!target) {
      spot.classList.add("no-target");
      arrow.classList.add("hidden");
      tip.style.left = `${Math.max(14, (vw - tipW) / 2)}px`;
      tip.style.top = `${Math.max(16, (vh - tipH) / 2)}px`;
      return;
    }

    const r = target.getBoundingClientRect();
    const pad = 6;
    spot.classList.remove("no-target");
    spot.style.top = `${Math.max(4, r.top - pad)}px`;
    spot.style.left = `${Math.max(4, r.left - pad)}px`;
    spot.style.width = `${Math.min(vw - 8, r.width + pad * 2)}px`;
    spot.style.height = `${Math.min(vh - 8, r.height + pad * 2)}px`;

    const centerX = r.left + r.width / 2;
    let tipLeft = Math.max(14, Math.min(vw - tipW - 14, centerX - tipW / 2));

    const spaceBelow = vh - r.bottom;
    const spaceAbove = r.top;
    let placeAbove = spaceBelow < tipH + 28 && spaceAbove > spaceBelow;

    let tipTop = placeAbove ? r.top - tipH - 18 : r.bottom + 18;
    tipTop = Math.max(14, Math.min(vh - tipH - 14, tipTop));

    tip.style.left = `${tipLeft}px`;
    tip.style.top = `${tipTop}px`;

    arrow.classList.remove("hidden", "arrow-top", "arrow-bottom");
    arrow.classList.add(placeAbove ? "arrow-bottom" : "arrow-top");
    const arrowLeft = Math.max(22, Math.min(tipW - 38, centerX - tipLeft - 8));
    arrow.style.left = `${arrowLeft}px`;
  }

  function renderTutorialSlide() {
    const slide = TUTORIAL_SLIDES[tutorialIndex] || TUTORIAL_SLIDES[0];
    if (slide.tab) switchTab(slide.tab);

    document.getElementById("tut-step-badge").textContent = `${tutorialIndex + 1} / ${TUTORIAL_SLIDES.length}`;
    document.getElementById("tut-icon").textContent = slide.icon;
    document.getElementById("tut-title").textContent = slide.title;
    document.getElementById("tut-desc").textContent = slide.desc;

    document.getElementById("tut-dots").innerHTML = TUTORIAL_SLIDES.map(
      (_, i) => `<span class="tutorial-dot ${i === tutorialIndex ? "active" : ""}"></span>`
    ).join("");

    document.getElementById("btn-tut-prev").classList.toggle("hidden", tutorialIndex === 0);
    document.getElementById("btn-tut-next").textContent =
      tutorialIndex === TUTORIAL_SLIDES.length - 1 ? "わかしを始める！" : "次へ →";

    const target = findVisibleTourTarget(slide.selector);
    if (target) {
      const r = target.getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight - 60) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
    requestAnimationFrame(() => {
      positionTourOverlay();
      setTimeout(positionTourOverlay, 260);
    });
  }

  function openTutorialModal() {
    tutorialIndex = 0;
    document.getElementById("modal-tutorial").classList.remove("hidden");
    renderTutorialSlide();
  }

  function closeTutorialModal() {
    document.getElementById("modal-tutorial").classList.add("hidden");
    try {
      localStorage.setItem(tutorialSeenKey(), "1");
    } catch {
      // ignore
    }
  }

  function maybeShowFirstLoginTutorial() {
    if (!state.auth.signedIn || !state.onboardingCompleted || !state.auth.uid) return;
    try {
      if (localStorage.getItem(tutorialSeenKey()) === "1") return;
    } catch {
      return;
    }
    const modal = document.getElementById("modal-tutorial");
    if (modal && modal.classList.contains("hidden")) {
      openTutorialModal();
    }
  }

  window.addEventListener("resize", positionTourOverlay);
  window.addEventListener("scroll", positionTourOverlay, true);

  function askConfirmDelete(title, message, onConfirm) {
    const modal = document.getElementById("modal-confirm-delete");
    const titleEl = document.getElementById("confirm-delete-title");
    const msgEl = document.getElementById("confirm-delete-message");
    if (!modal || !titleEl || !msgEl) {
      if (window.confirm(`${title || "削除しますか？"}\n\n${message || "この操作は取り消せません。"}`)) {
        if (typeof onConfirm === "function") onConfirm();
      }
      return;
    }
    pendingConfirmDeleteAction = onConfirm;
    titleEl.textContent = title || "削除しますか？";
    msgEl.textContent = message || "この操作は取り消せません。本当に削除してもよろしいですか？";
    modal.classList.remove("hidden");
  }
  let pendingCashProofPhoto = null;
  let audioCtx = null;
  let firebaseAuth = null;
  let db = null;
  let unsubscribeHouse = null;
  let prevHouseSnapshot = null;
  let lpSlideIdx = 0;
  let lpAutoPlay = true;
  let lpTimer = null;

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

  function calculateAgeFromBirthday(birthdayStr) {
    if (!birthdayStr || !/^\d{4}-\d{2}-\d{2}$/.test(birthdayStr)) return null;
    const [y, m, d] = birthdayStr.split("-").map((n) => parseInt(n, 10));
    const now = new Date();
    let age = now.getFullYear() - y;
    if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) {
      age -= 1;
    }
    return age >= 0 && age <= 130 ? age : null;
  }

  function formatBirthdayJa(birthdayStr) {
    if (!birthdayStr || !/^\d{4}-\d{2}-\d{2}$/.test(birthdayStr)) return "";
    const [y, m, d] = birthdayStr.split("-").map((n) => parseInt(n, 10));
    return `${y}年${m}月${d}日生まれ`;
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
    return (
      state.users[state.currentUserId] || {
        id: state.auth.uid || "me",
        name: state.auth.displayName || "ユーザー",
        initial: (state.auth.displayName || "U").slice(0, 1),
        role: "child",
        roleLabel: "",
        balance: 0,
        savings: 0,
        totalEarned: 0
      }
    );
  }

  /* ==================== Cloud Firestore 同期 ==================== */
  async function persistHouseToCloud() {
    if (!db || !state.family.inviteCode) return;
    try {
      await db.collection("houses").doc(state.family.inviteCode).update({
        name: state.family.name,
        memberUids: Object.keys(state.users),
        members: state.users,
        quests: [
          ...state.quests,
          ...(Array.isArray(state.plans) ? state.plans.map((p) => ({ ...p, kind: "plan" })) : []),
          ...(Array.isArray(state.sharedKakeiboNotes)
            ? state.sharedKakeiboNotes.map((n) => ({ ...n, kind: "kb_note" }))
            : [])
        ],
        requests: state.requests,
        cashouts: state.cashouts,
        transactions: state.transactions.slice(0, 100),
        updatedAt: Date.now()
      });
    } catch (err) {
      console.error("Firestore save error:", err);
      showSnackbar("クラウド保存に失敗しました（通信または権限を確認してください）");
    }
  }

  function stopHouseListener() {
    if (unsubscribeHouse) {
      unsubscribeHouse();
      unsubscribeHouse = null;
    }
    prevHouseSnapshot = null;
  }

  function sendBrowserNotification(title, body) {
    if (!state.notifyEnabled) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    try {
      new Notification(title, {
        body,
        icon: "./icon.svg",
        badge: "./icon.svg"
      });
    } catch {
      // ignore
    }
  }

  function notifyHouseDiff(prev, next, myUid) {
    if (!prev || !myUid) return;
    const me = (next.members || {})[myUid];
    if (!me) return;

    const prevReqMap = new Map((prev.requests || []).map((r) => [r.id, r]));
    (next.requests || []).forEach((r) => {
      const old = prevReqMap.get(r.id);
      const sender = (next.members || {})[r.fromId];
      const senderName = sender ? sender.name : "家族";
      if (!old && r.fromId !== myUid && me.role === "parent") {
        const msg = `${senderName}から「${r.title}（${fmt(r.amount)}円）」の申請が届きました`;
        sendBrowserNotification("わかし：新しい申請を受け取りました", msg);
        showSnackbar(`🔔 ${msg}`);
        playCoinSound();
      } else if (old && r.fromId === myUid && old.status !== r.status) {
        if (r.status === "approved") {
          const amt = r.finalAmount ?? r.amount;
          const msg = `「${r.title}」が承認されました（+${fmt(amt)}円）`;
          sendBrowserNotification("わかし：申請が承認されました", msg);
          showSnackbar(`🎉 ${msg}`);
          playCoinSound();
        } else if (r.status === "negotiating" && r.negotiation) {
          const msg = `「${r.title}」に ${fmt(r.negotiation.proposedAmount)}円 の提案が届いています`;
          sendBrowserNotification("わかし：金額の交渉が届きました", msg);
          showSnackbar(`💬 ${msg}`);
        } else if (r.status === "rejected") {
          const msg = `「${r.title}」は見送りになりました`;
          sendBrowserNotification("わかし：申請の結果", msg);
          showSnackbar(msg);
        }
      }
    });

    // 新しいお手伝い募集（親→子ども）
    const prevQuestIds = new Set((prev.quests || []).map((q) => q.id));
    if (me.role !== "parent") {
      (next.quests || []).forEach((q) => {
        if (!prevQuestIds.has(q.id)) {
          const msg = `「${q.title}（+${fmt(q.reward)}円）」のお手伝いが募集されました`;
          sendBrowserNotification("わかし：新しいお手伝い募集", msg);
          showSnackbar(`🔔 ${msg}`);
        }
      });
    }

    const prevCoMap = new Map((prev.cashouts || []).map((c) => [c.id, c]));
    (next.cashouts || []).forEach((c) => {
      const old = prevCoMap.get(c.id);
      const sender = (next.members || {})[c.fromId];
      const senderName = sender ? sender.name : "家族";
      const isDeposit = c.kind === "deposit";
      if (!old && c.fromId !== myUid && me.role === "parent" && c.status === "pending") {
        const msg = isDeposit
          ? `${senderName}から ${fmt(c.amount)}円 の「親にお金を預ける」申請（写真つき📷）が届きました`
          : `${senderName}から ${fmt(c.amount)}円 の「親からお金をもらう」申請が届きました`;
        sendBrowserNotification(isDeposit ? "わかし：お金の預け入れ申請" : "わかし：お金をもらう申請", msg);
        showSnackbar(`🔔 ${msg}`);
        playCoinSound();
      } else if (old && old.status !== c.status) {
        if (!isDeposit && c.status === "placed" && c.fromId === myUid) {
          const msg = `親が ${fmt(c.amount)}円 を置きました！写真を確認して受け取ってね`;
          sendBrowserNotification("わかし：現金を置きました", msg);
          showSnackbar(`📷 ${msg}`);
          playCoinSound();
        } else if (isDeposit && c.status === "completed" && c.fromId === myUid) {
          const msg = `親が ${fmt(c.amount)}円 を預かりました（写真あり）！おうち口座に入金されました`;
          sendBrowserNotification("わかし：おうち口座への預け入れ完了", msg);
          showSnackbar(`🏦 ${msg}`);
          playCoinSound();
        } else if (!isDeposit && c.status === "completed" && c.fromId !== myUid && me.role === "parent") {
          const msg = `${senderName}が ${fmt(c.amount)}円 を受け取りました（証拠写真あり）`;
          sendBrowserNotification("わかし：現金の受け取り完了", msg);
          showSnackbar(`✅ ${msg}`);
        }
      }
    });

    // 家計簿と残高の自動連携：新しく承認されたお手伝い・ボーナス収入を家計簿へ自動追記（口座⇔財布の内部移動は二重計上しない）
    if (isKakeiboBalanceSyncEnabled()) {
      const prevTxIds = new Set((prev.transactions || []).map((t) => t.id));
      const newIncomes = (next.transactions || []).filter(
        (t) => !prevTxIds.has(t.id) && t.userId === myUid && t.type === "in" && t.amount > 0 && !t.isTransfer
      );
      if (newIncomes.length > 0) {
        appendIncomesToKakeibo(newIncomes);
      }
    }
  }

  function subscribeToHouse(houseCode) {
    stopHouseListener();
    if (!db || !houseCode) return;
    unsubscribeHouse = db
      .collection("houses")
      .doc(houseCode)
      .onSnapshot(
        (doc) => {
          if (!doc.exists) {
            state.onboardingCompleted = false;
            state.family = { name: "", inviteCode: "", ownerUid: "" };
            state.users = {};
            state.quests = [];
            state.requests = [];
            state.cashouts = [];
            state.transactions = [];
            prevHouseSnapshot = null;
            renderAll();
            return;
          }
          const data = doc.data();
          const members = data.members || {};
          if (!members[state.auth.uid]) {
            state.onboardingCompleted = false;
            prevHouseSnapshot = null;
            renderAll();
            return;
          }

          const rawQuests = Array.isArray(data.quests) ? data.quests : [];
          const choreQuests = rawQuests.filter((q) => q && q.kind !== "plan" && q.kind !== "kb_note");
          const familyPlans = rawQuests.filter((q) => q && q.kind === "plan");
          const sharedKbNotes = rawQuests.filter((q) => q && q.kind === "kb_note");

          if (prevHouseSnapshot) {
            notifyHouseDiff(prevHouseSnapshot, { ...data, quests: choreQuests }, state.auth.uid);
          }
          prevHouseSnapshot = {
            quests: choreQuests,
            requests: Array.isArray(data.requests) ? data.requests : [],
            cashouts: Array.isArray(data.cashouts) ? data.cashouts : [],
            transactions: Array.isArray(data.transactions) ? data.transactions : []
          };

          state.family = {
            name: data.name || "マイホーム",
            inviteCode: data.code || houseCode,
            ownerUid: data.ownerUid || ""
          };
          state.memberUids = Array.isArray(data.memberUids) ? data.memberUids : Object.keys(members);
          state.users = members;
          state.quests = choreQuests;
          state.plans = familyPlans;
          state.sharedKakeiboNotes = sharedKbNotes;
          state.requests = Array.isArray(data.requests) ? data.requests : [];
          state.cashouts = Array.isArray(data.cashouts) ? data.cashouts : [];
          state.transactions = Array.isArray(data.transactions) ? data.transactions : [];
          state.currentUserId = state.auth.uid;
          state.onboardingCompleted = true;

          // 誕生日を超えていたら自動で年齢を最新化してクラウドへ保存
          const me = members[state.auth.uid];
          if (me && me.birthday) {
            state.auth.birthday = me.birthday;
            const latestAge = calculateAgeFromBirthday(me.birthday);
            if (latestAge !== null && latestAge !== me.age) {
              me.age = latestAge;
              const occ = me.occupation || STUDENT_LABELS[me.studentType] || "";
              me.roleLabel = `${occ}${latestAge !== null ? `・${latestAge}歳` : ""}`;
              state.auth.age = latestAge;
              persistHouseToCloud();
              saveUserProfileDoc(state.family.inviteCode);
              showSnackbar(`お誕生日おめでとうございます！年齢が ${latestAge}歳 に自動更新されました`);
            } else if (latestAge !== null) {
              state.auth.age = latestAge;
            }
          }
          renderAll();
        },
        (err) => {
          console.error("Firestore snapshot error:", err);
          showSnackbar("クラウド同期の読み込みに失敗しました");
        }
      );
  }

  async function saveUserProfileDoc(houseId) {
    if (!db || !state.auth.uid) return;
    const isParent = state.auth.studentType === "parent";
    await db
      .collection("users")
      .doc(state.auth.uid)
      .set(
        {
          uid: state.auth.uid,
          email: state.auth.email || "",
          displayName: state.auth.displayName || "ユーザー",
          photoURL: state.auth.photoURL || "",
          age: state.auth.age ?? null,
          studentType: state.auth.studentType || "junior",
          role: isParent ? "parent" : "child",
          houseId: houseId || null,
          updatedAt: Date.now()
        },
        { merge: true }
      );
  }

  async function loadSignedInUserFromCloud(fbUser) {
    state.auth.signedIn = true;
    state.auth.uid = fbUser.uid;
    state.auth.email = fbUser.email || "";
    state.auth.displayName = state.auth.displayName || fbUser.displayName || "Googleユーザー";
    state.auth.photoURL = fbUser.photoURL || "";
    state.currentUserId = fbUser.uid;

    if (!db) {
      renderAll();
      return;
    }

    try {
      const userSnap = await db.collection("users").doc(fbUser.uid).get();
      if (userSnap.exists) {
        const uData = userSnap.data();
        if (uData.displayName) state.auth.displayName = uData.displayName;
        if (uData.age) state.auth.age = uData.age;
        if (uData.studentType) {
          state.auth.studentType = uData.studentType;
          selectedStudentType = uData.studentType;
        }
        if (uData.houseId) {
          const houseSnap = await db.collection("houses").doc(uData.houseId).get();
          if (houseSnap.exists && houseSnap.data().members && houseSnap.data().members[fbUser.uid]) {
            subscribeToHouse(uData.houseId);
            return;
          }
        }
      }
      state.onboardingCompleted = false;
      renderAll();
    } catch (err) {
      console.error("User load error:", err);
      state.onboardingCompleted = false;
      renderAll();
    }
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
    localStorage.setItem(THEME_STORAGE_KEY, state.theme);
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
    }, 2800);
  }

  /* ==================== Domain Helpers ==================== */
  let cashoutMode = "withdraw";
  let depositSource = "wallet";
  let pendingDepositPhoto = null;

  function addTransaction(userId, type, icon, title, sub, amount, extra = null) {
    const entry = {
      id: uid("tx"),
      userId,
      type,
      icon,
      title,
      sub,
      amount,
      createdAt: Date.now()
    };
    if (extra && typeof extra === "object") {
      if (extra.cashoutId) entry.cashoutId = extra.cashoutId;
      if (extra.photo) entry.photo = extra.photo;
      if (extra.isTransfer) entry.isTransfer = true;
    }
    state.transactions.unshift(entry);
  }

  function countBadgesForUser(userId) {
    const u = state.users[userId];
    if (!u) return 0;
    if (u.role === "parent") {
      return (
        state.requests.filter((r) => r.status === "pending").length +
        state.cashouts.filter((c) => c.status === "pending").length
      );
    }
    return (
      state.requests.filter((r) => r.fromId === userId && r.status === "negotiating").length +
      state.cashouts.filter((c) => c.fromId === userId && c.kind !== "deposit" && c.status === "placed").length
    );
  }

  function canManageHouse(user = currentUser()) {
    return Boolean(user && (user.role === "parent" || state.family.ownerUid === user.id));
  }

  function getReservedBalance(userId) {
    const pendingCashoutSum = (state.cashouts || [])
      .filter((c) => c.fromId === userId && c.kind !== "deposit" && (c.status === "pending" || c.status === "placed"))
      .reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
    const pendingReverseSum = (state.requests || [])
      .filter(
        (r) =>
          r.fromId === userId &&
          r.cat === "reverse" &&
          (r.status === "pending" || r.status === "negotiating")
      )
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    return pendingCashoutSum + pendingReverseSum;
  }

  function getAvailableBalance(userId) {
    const u = state.users[userId] || currentUser();
    const bal = Number(u ? u.balance : 0) || 0;
    return Math.max(0, bal - getReservedBalance(userId));
  }

  function getReservedRealCash(userId) {
    return (state.cashouts || [])
      .filter(
        (c) =>
          c.fromId === userId &&
          c.kind === "deposit" &&
          c.depositSource === "wallet" &&
          c.status === "pending"
      )
      .reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  }

  function getAvailableRealCash(userId) {
    const u = state.users[userId] || currentUser();
    const real = Number(u ? u.realCash : 0) || 0;
    return Math.max(0, real - getReservedRealCash(userId));
  }

  function openApplySheet() {
    pendingQuestId = null;
    renderApplySheet();
    document.getElementById("sheet-apply").classList.remove("hidden");
  }

  function syncCashoutSheetUi() {
    const u = currentUser();
    const bal = Number(u.balance) || 0;
    const reserved = getReservedBalance(u.id);
    const avail = getAvailableBalance(u.id);
    const reservedReal = getReservedRealCash(u.id);
    const availReal = getAvailableRealCash(u.id);
    const isDeposit = cashoutMode === "deposit";

    document.querySelectorAll("#cashout-mode-tabs .m3-chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.cashoutMode === cashoutMode);
    });
    document.querySelectorAll("#deposit-source-chips .m3-chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.depositSrc === depositSource);
    });

    const titleEl = document.getElementById("cashout-sheet-title");
    if (titleEl) {
      titleEl.textContent = isDeposit ? "🏦 親にお金を預ける（写真管理）" : "🏧 親からお金をもらう（写真管理）";
    }

    const sumLbl1 = document.getElementById("cashout-sum-label-1");
    if (sumLbl1) sumLbl1.textContent = "現在のおうち口座残高";
    document.getElementById("cashout-current-balance").textContent = `${fmt(bal)}円`;

    const resRow = document.getElementById("cashout-reserved-row");
    const resLbl = document.getElementById("cashout-reserved-label");
    const resEl = document.getElementById("cashout-reserved-balance");
    if (resRow && resEl) {
      if (isDeposit) {
        resRow.classList.toggle("hidden", reservedReal <= 0);
        if (resLbl) resLbl.textContent = "預け入れ手続き中（財布）";
        resEl.textContent = `-${fmt(reservedReal)}円`;
      } else {
        resRow.classList.toggle("hidden", reserved <= 0);
        if (resLbl) resLbl.textContent = "もらう手続き中（ロック中）";
        resEl.textContent = `-${fmt(reserved)}円`;
      }
    }

    const availLbl = document.getElementById("cashout-avail-label");
    const availEl = document.getElementById("cashout-available-balance");
    if (isDeposit) {
      if (availLbl) availLbl.textContent = "自分の財布の現金（預け可能）";
      if (availEl) availEl.textContent = `${fmt(availReal)}円`;
    } else {
      if (availLbl) availLbl.textContent = "いま親からもらえる金額";
      if (availEl) availEl.textContent = `${fmt(avail)}円`;
    }

    const flowEl = document.getElementById("cashout-flow-steps");
    if (flowEl) {
      flowEl.innerHTML = isDeposit
        ? `<span>① 預ける現金を撮影📷</span><span class="ms">arrow_forward</span><span>② 親が受取写真📷</span><span class="ms">arrow_forward</span><span>③ おうち口座へ入金！</span>`
        : `<span>① もらう申請</span><span class="ms">arrow_forward</span><span>② 親が置いて写真📷</span><span class="ms">arrow_forward</span><span>③ 受取写真📷で財布へ！</span>`;
    }

    document.getElementById("deposit-source-group").classList.toggle("hidden", !isDeposit);
    document.getElementById("deposit-photo-group").classList.toggle("hidden", !isDeposit);

    const amtLbl = document.getElementById("cashout-amount-label");
    if (amtLbl) amtLbl.textContent = isDeposit ? "親に預ける金額（円）" : "親からもらいたい金額（円）";

    const amtInput = document.getElementById("cashout-amount");
    if (amtInput) {
      if (isDeposit) {
        amtInput.max = depositSource === "wallet" && availReal > 0 ? String(availReal) : "10000000";
      } else {
        amtInput.max = String(Math.max(10, avail));
      }
    }

    const allPresetBtn = document.getElementById("btn-cashout-preset-all");
    if (allPresetBtn) {
      if (isDeposit) {
        allPresetBtn.textContent = "財布の全額";
        allPresetBtn.classList.toggle("hidden", depositSource !== "wallet" || availReal < 10);
      } else {
        allPresetBtn.textContent = "全額もらう";
        allPresetBtn.classList.toggle("hidden", avail < 10);
      }
    }

    const memoLbl = document.getElementById("cashout-memo-label");
    const memoInput = document.getElementById("cashout-memo");
    if (memoLbl) {
      memoLbl.textContent = isDeposit
        ? "メモ（置いた場所・お年玉など・任意）"
        : "メモ（使い道など・任意）";
    }
    if (memoInput) {
      memoInput.placeholder = isDeposit
        ? "例：お年玉を預けます / リビングの机に置いたよ"
        : "例：友達とお出かけ / 文房具を買う";
    }

    const submitBtn = document.getElementById("btn-submit-cashout");
    const submitIcon = document.getElementById("btn-submit-cashout-icon");
    const submitTxt = document.getElementById("btn-submit-cashout-text");
    if (submitIcon) submitIcon.textContent = isDeposit ? "photo_camera" : "local_atm";
    if (submitTxt) {
      submitTxt.textContent = isDeposit
        ? "写真をつけて親にお金を預ける"
        : "親にお金をもらう申請を送る";
    }
    if (submitBtn) {
      submitBtn.disabled = !isDeposit && avail < 10;
    }
  }

  function openCashoutSheet(initialMode = "withdraw") {
    const u = currentUser();
    cashoutMode = initialMode === "deposit" ? "deposit" : "withdraw";
    const avail = getAvailableBalance(u.id);
    const availReal = getAvailableRealCash(u.id);
    depositSource = availReal >= 10 ? "wallet" : "hand";
    pendingDepositPhoto = null;
    const depPhotoInput = document.getElementById("deposit-photo");
    if (depPhotoInput) depPhotoInput.value = "";
    const depPrevWrap = document.getElementById("deposit-photo-preview-wrap");
    if (depPrevWrap) depPrevWrap.classList.add("hidden");

    syncCashoutSheetUi();

    const amtInput = document.getElementById("cashout-amount");
    if (amtInput) {
      if (cashoutMode === "deposit") {
        amtInput.value = String(depositSource === "wallet" && availReal >= 10 ? Math.min(1000, availReal) : 1000);
      } else {
        amtInput.value = String(avail >= 100 ? 100 : Math.max(10, avail));
      }
    }
    document.getElementById("sheet-cashout").classList.remove("hidden");
  }

  function openAccountDialog() {
    renderAccountSwitcher();
    document.getElementById("modal-accounts").classList.remove("hidden");
  }

  function populateProfileSelect(group, selectEl, labelEl, otherWrapEl, otherInputEl, currentOccupation = "") {
    const opts = PROFILE_OPTIONS[group] || PROFILE_OPTIONS.student;
    labelEl.textContent = group === "student" ? "学年・学校区分" : "職業・区分";
    selectEl.innerHTML = opts
      .map((o) => `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label || o.value)}</option>`)
      .join("");

    const exact = opts.find((o) => o.value !== "__other__" && o.value === currentOccupation);
    if (exact) {
      selectEl.value = exact.value;
      otherWrapEl.classList.add("hidden");
      otherInputEl.value = "";
    } else if (currentOccupation) {
      selectEl.value = "__other__";
      otherWrapEl.classList.remove("hidden");
      otherInputEl.value = currentOccupation;
    } else {
      selectEl.value = opts[0].value;
      otherWrapEl.classList.add("hidden");
      otherInputEl.value = "";
    }
  }

  function resolveProfileChoice(group, selectEl, otherInputEl) {
    const val = selectEl.value;
    const opts = PROFILE_OPTIONS[group] || PROFILE_OPTIONS.student;
    if (val === "__other__") {
      const custom = otherInputEl.value.trim();
      return {
        occupation: custom || (group === "adult" ? "その他（大人）" : "その他（学生）"),
        studentType: group === "adult" ? "parent" : "junior"
      };
    }
    const found = opts.find((o) => o.value === val) || opts[0];
    return {
      occupation: found.value,
      studentType: found.type
    };
  }

  function guessProfileFromAge(age) {
    if (age === null || age === undefined) return { group: "student", occupation: "中学生", studentType: "junior" };
    if (age <= 6) return { group: "student", occupation: "幼稚園・保育園", studentType: "elementary" };
    if (age <= 12) return { group: "student", occupation: "小学生", studentType: "elementary" };
    if (age <= 15) return { group: "student", occupation: "中学生", studentType: "junior" };
    if (age <= 18) return { group: "student", occupation: "高校生", studentType: "high" };
    if (age <= 22) return { group: "student", occupation: "大学生・大学院生", studentType: "univ" };
    return { group: "adult", occupation: "会社員", studentType: "parent" };
  }

  function openSettingsSheet() {
    const me = currentUser();
    const isManager = canManageHouse(me);
    const famInput = document.getElementById("set-family-name");
    famInput.value = state.family.name;
    famInput.disabled = !isManager;

    document.getElementById("set-nickname").value = me.name || state.auth.displayName || "";
    document.getElementById("set-birthday").value = me.birthday || state.auth.birthday || "";
    setGroup = me.role === "parent" ? "adult" : "student";
    document.querySelectorAll("#set-group-chips .m3-chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.setGroup === setGroup);
      if (c.dataset.setGroup === "adult") {
        c.disabled = !isManager;
        c.style.opacity = isManager ? "1" : "0.45";
      }
    });
    const resetBtn = document.getElementById("btn-reset-demo");
    if (resetBtn) resetBtn.classList.toggle("hidden", !isManager);

    populateProfileSelect(
      setGroup,
      document.getElementById("set-detail-select"),
      document.getElementById("set-detail-label"),
      document.getElementById("set-other-wrap"),
      document.getElementById("set-other-input"),
      me.occupation || state.auth.occupation || ""
    );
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

  function setOnboardingStep(step) {
    onboardingStep = step;
    const stepMap = {
      "1": { id: "onb-step-1", pct: 25, label: "ステップ 1 / 4" },
      "2": { id: "onb-step-2", pct: 50, label: "ステップ 2 / 4" },
      "3": { id: "onb-step-3", pct: 75, label: "ステップ 3 / 4" },
      create: { id: "onb-step-create", pct: 100, label: "ステップ 4 / 4" },
      join: { id: "onb-step-join", pct: 100, label: "ステップ 4 / 4" }
    };
    Object.values(stepMap).forEach((info) => {
      document.getElementById(info.id).classList.toggle("hidden", info.id !== stepMap[step].id);
    });
    document.getElementById("onb-progress-bar").style.width = `${stepMap[step].pct}%`;
    document.getElementById("onb-step-count").textContent = stepMap[step].label;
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
    const bdayInput = document.getElementById("onb-birthday");
    if (state.auth.birthday && !bdayInput.value) {
      bdayInput.value = state.auth.birthday;
    }
    document.getElementById("onb-birthday-hint").textContent = state.auth.birthday
      ? "Googleアカウントから生年月日を読み取りました。内容を確認して「次へ」を押してください。"
      : "まず、表示名と生年月日を入力してください。";

    const computedAge = calculateAgeFromBirthday(state.auth.birthday) ?? state.auth.age ?? 0;
    document.getElementById("onb-age-preview").textContent = String(computedAge);
    document.getElementById("onb-birthday-preview").textContent = state.auth.birthday
      ? `${formatBirthdayJa(state.auth.birthday)}・誕生日が来ると自動で年齢が更新されます`
      : "";

    document.querySelectorAll("#onb-group-chips .m3-chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.group === onbGroup);
    });
    populateProfileSelect(
      onbGroup,
      document.getElementById("onb-detail-select"),
      document.getElementById("onb-detail-label"),
      document.getElementById("onb-other-wrap"),
      document.getElementById("onb-other-input"),
      state.auth.occupation || ""
    );

    setOnboardingStep(onboardingStep);
  }

  function renderAll() {
    syncViewVisibility();
    applyTheme();
    if (!state.auth.signedIn || !state.onboardingCompleted) return;
    renderChrome();
    renderHome();
    renderApplySheet();
    renderReviewTab();
    renderPlanTab();
    renderKakeiboTab();
    renderHistoryTab();
    maybeShowFirstLoginTutorial();
  }

  function renderChrome() {
    const user = currentUser();
    const isParent = user.role === "parent";

    document.getElementById("family-name-label").textContent = state.family.name || "マイホーム";
    document.getElementById("house-invite-code").textContent = state.family.inviteCode || "----";
    document.getElementById("sound-icon").textContent = state.soundEnabled ? "volume_up" : "volume_off";
    const notifyGranted = typeof Notification !== "undefined" && Notification.permission === "granted";
    document.getElementById("notify-icon").textContent =
      state.notifyEnabled && notifyGranted ? "notifications_active" : "notifications_off";

    const signedLabel = document.getElementById("google-signed-in-label");
    if (signedLabel) {
      const profileMeta = [
        state.auth.age ? `${state.auth.age}歳` : "",
        STUDENT_LABELS[state.auth.studentType] || ""
      ]
        .filter(Boolean)
        .join("・");
      signedLabel.textContent = `${state.auth.email || ""}${profileMeta ? `（${profileMeta}）` : ""}`;
    }

    const avBtn = document.getElementById("btn-account-menu");
    avBtn.classList.toggle("is-parent", isParent);
    const avInner = document.getElementById("current-avatar-initial");
    if (state.auth.photoURL) {
      avInner.innerHTML = `<img src="${escapeHtml(state.auth.photoURL)}" alt="Googleプロフィール" />`;
    } else {
      avInner.textContent = user.initial;
    }

    const myBadge = countBadgesForUser(user.id);
    document.getElementById("avatar-alert-dot").classList.toggle("hidden", myBadge === 0);

    const mobileFab = document.getElementById("mobile-fab-btn");
    if (mobileFab) mobileFab.classList.toggle("hidden", !isParent);
    const railFab = document.getElementById("rail-fab-btn");
    if (railFab) railFab.classList.toggle("hidden", !isParent);
    document.getElementById("mobile-fab-label").textContent = "お手伝いを申請する";
    document.getElementById("mobile-fab-icon").textContent = isParent ? "campaign" : "add";
    document.getElementById("rail-fab-icon").textContent = isParent ? "campaign" : "add";

    document.querySelectorAll("[data-review-badge]").forEach((el) => {
      if (myBadge > 0) {
        el.textContent = String(myBadge);
        el.classList.remove("hidden");
      } else {
        el.classList.add("hidden");
      }
    });
  }

  async function deleteFamilyMember(memberId) {
    if (memberId === state.currentUserId) {
      showSnackbar("自分のアカウントは下の「自分のアカウントを削除」から削除してください");
      return;
    }
    const target = state.users[memberId];
    if (!target) return;
    askConfirmDelete(
      "メンバーを削除しますか？",
      `「${target.name}」をこの家から削除します。関連する履歴も削除され、元に戻せません。`,
      async () => {
        delete state.users[memberId];
        state.requests = state.requests.filter((r) => r.fromId !== memberId);
        state.cashouts = state.cashouts.filter((c) => c.fromId !== memberId);
        state.transactions = state.transactions.filter((tx) => tx.userId !== memberId);
        await persistHouseToCloud();
        renderAll();
        renderAccountSwitcher();
        showSnackbar(`${target.name} を家から削除しました`);
      }
    );
  }

  function renderAccountSwitcher() {
    const listEl = document.getElementById("account-switcher-list");
    const me = currentUser();
    const canRemoveOthers = me.role === "parent" || state.family.ownerUid === me.id;
    listEl.innerHTML = Object.values(state.users)
      .map((u) => {
        const isMe = u.id === state.currentUserId;
        return `
          <div class="account-row-wrap">
            <div class="account-row ${isMe ? "active" : ""}" style="cursor: default;">
              <span class="acc-circle ${u.role === "parent" ? "is-parent" : ""}">
                ${u.photoURL ? `<img src="${escapeHtml(u.photoURL)}" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover;" />` : escapeHtml(u.initial)}
              </span>
              <div class="acc-info">
                <div class="acc-name">${escapeHtml(u.name)}${isMe ? "（あなた）" : ""}</div>
                <div class="acc-role">${escapeHtml(u.roleLabel)}・残高 ${fmt(u.balance)}円</div>
              </div>
              ${isMe ? `<span class="ms">check</span>` : ""}
            </div>
            ${
              !isMe && canRemoveOthers
                ? `<button type="button" class="m3-icon-btn member-del-btn" data-delete-member="${u.id}" title="${escapeHtml(u.name)}を削除"><span class="ms">delete</span></button>`
                : ""
            }
          </div>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-delete-member]").forEach((btn) => {
      btn.addEventListener("click", () => deleteFamilyMember(btn.dataset.deleteMember));
    });
  }

  function renderHome() {
    const user = currentUser();
    const isParent = user.role === "parent";
    const avail = getAvailableBalance(user.id);
    const reserved = getReservedBalance(user.id);
    const realCash = Number(user.realCash) || 0;

    // 親画面では家族（子ども）のおうち口座預かり合計を表示
    const childrenTotal = Object.values(state.users)
      .filter((u) => u.role !== "parent")
      .reduce((s, u) => s + (Number(u.balance) || 0), 0);

    document.getElementById("wallet-balance-label").textContent = isParent
      ? `🏧 おうちATM（子ども預かり合計）`
      : `🏧 ${user.name}のおうち口座（親に預けている残高）`;
    document.getElementById("card-role-badge").textContent = isParent ? "親・管理者" : user.roleLabel || "メンバー";
    document.getElementById("card-balance").textContent = fmt(isParent ? childrenTotal : user.balance);
    document.getElementById("card-savings-pill").textContent = isParent
      ? `家族 ${Object.keys(state.users).length}人 ・ 未対応 ${countBadgesForUser(user.id)}件 ・ 自分の財布 ¥${fmt(realCash)}`
      : `いまもらえる ${fmt(avail)}円${reserved > 0 ? `（手続き中 ${fmt(reserved)}円）` : ""} ・ 👛 財布 ${fmt(realCash)}円`;

    const qa = document.getElementById("quick-actions");
    if (isParent) {
      qa.innerHTML = `
        <button class="m3-btn-filled" data-open-apply="1">
          <span class="ms">add</span><span>お手伝いを申請する</span>
        </button>
        <button class="m3-btn-tonal" data-open-parent-deposit="1">
          <span class="ms">photo_camera</span><span>お金の預かり・受け渡し</span>
        </button>
      `;
    } else {
      qa.innerHTML = `
        <button class="m3-btn-filled" data-open-cashout="withdraw">
          <span class="ms">local_atm</span><span>親からお金をもらう</span>
        </button>
        <button class="m3-btn-tonal" data-open-cashout="deposit">
          <span class="ms">savings</span><span>親にお金を預ける</span>
        </button>
      `;
    }
    qa.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.go)));
    qa.querySelectorAll("[data-open-apply]").forEach((b) => b.addEventListener("click", openApplySheet));
    qa.querySelectorAll("[data-open-cashout]").forEach((b) =>
      b.addEventListener("click", () => openCashoutSheet(b.dataset.openCashout || "withdraw"))
    );
    qa.querySelectorAll("[data-open-parent-deposit]").forEach((b) =>
      b.addEventListener("click", () => {
        const hasPendingCash = state.cashouts.some((c) => c.status === "pending");
        if (hasPendingCash) {
          switchTab("tab-review");
          return;
        }
        switchTab("tab-history");
        const btn = document.getElementById("btn-add-app-money");
        if (btn) btn.click();
      })
    );

    // 5タブ連携ミニハブ
    const hubEl = document.getElementById("home-hub-grid");
    if (hubEl) {
      const myBadgeCount = countBadgesForUser(user.id);
      const activeCashoutCount = isParent
        ? state.cashouts.filter((c) => c.status === "pending" || c.status === "placed").length
        : state.cashouts.filter((c) => c.fromId === user.id && (c.status === "pending" || c.status === "placed")).length;

      const sortedPlans = [...(state.plans || [])].sort((a, b) =>
        (a.startDate || "9999-99-99").localeCompare(b.startDate || "9999-99-99")
      );
      const upcomingPlan =
        sortedPlans.find((p) => !getPlanCountdown(p.startDate, p.endDate).past) || sortedPlans[0] || null;
      const planText = upcomingPlan
        ? `${upcomingPlan.title}（${getPlanCountdown(upcomingPlan.startDate, upcomingPlan.endDate).text}）`
        : "計画を作る →";

      const activeKb = getActiveKakeiboNote();
      const kbSum = KakeiboEngine.evaluateDocument((activeKb && activeKb.content) || "");
      const kbText = `${kbSum.netBalance >= 0 ? "+" : "-"}¥${fmt(Math.abs(kbSum.netBalance))}（支出 ¥${fmt(kbSum.totalExpense)}）`;

      const listStatusText =
        myBadgeCount > 0
          ? `要対応 ${myBadgeCount}件`
          : activeCashoutCount > 0
          ? `お金の写真管理 ${activeCashoutCount}件`
          : "すべて完了";

      hubEl.innerHTML = `
        <button type="button" class="hub-mini-card" data-hub-go="tab-review">
          <span class="hub-mini-icon"><span class="ms">photo_camera</span></span>
          <div class="hub-mini-body">
            <div class="hub-mini-label">リスト・お金の写真管理</div>
            <div class="hub-mini-val">${escapeHtml(listStatusText)}</div>
          </div>
        </button>
        <button type="button" class="hub-mini-card" data-hub-go="tab-plan">
          <span class="hub-mini-icon"><span class="ms">calendar_month</span></span>
          <div class="hub-mini-body">
            <div class="hub-mini-label">家の計画表</div>
            <div class="hub-mini-val">${escapeHtml(planText)}</div>
          </div>
        </button>
        <button type="button" class="hub-mini-card" data-hub-go="tab-kakeibo">
          <span class="hub-mini-icon"><span class="ms">calculate</span></span>
          <div class="hub-mini-body">
            <div class="hub-mini-label">家計簿（${escapeHtml(activeKb ? activeKb.title : "今月")}）</div>
            <div class="hub-mini-val">${escapeHtml(kbText)}</div>
          </div>
        </button>
        <button type="button" class="hub-mini-card" data-hub-go="tab-history">
          <span class="hub-mini-icon"><span class="ms">account_balance_wallet</span></span>
          <div class="hub-mini-body">
            <div class="hub-mini-label">財布の現金＋おうち口座</div>
            <div class="hub-mini-val">合計 ¥${fmt((Number(user.balance) || 0) + realCash)}</div>
          </div>
        </button>
      `;
      hubEl.querySelectorAll("[data-hub-go]").forEach((b) => {
        b.addEventListener("click", () => switchTab(b.dataset.hubGo));
      });
    }

    const alertArea = document.getElementById("home-alert-area");
    const myBadge = countBadgesForUser(user.id);
    if (myBadge > 0) {
      const msg = isParent
        ? `未対応の申請・現金リクエストが ${myBadge}件 あります`
        : `交渉や「現金を置きました」通知が ${myBadge}件 あります`;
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

    document.getElementById("btn-goto-add-quest").classList.toggle("hidden", !isParent);
    const questEl = document.getElementById("home-quest-list");
    if (state.quests.length === 0) {
      questEl.innerHTML = `<div class="list-row"><div class="list-sub">現在申請中のお手伝いはありません</div></div>`;
    } else {
      questEl.innerHTML = state.quests
        .map(
          (q) => {
            const alreadyApplied = state.requests.some(
              (r) =>
                (r.status === "pending" || r.status === "negotiating") &&
                (r.questId === q.id || (r.title === q.title && r.amount === q.reward))
            );
            const acceptedUser = q.acceptedBy ? state.users[q.acceptedBy] : null;
            const acceptedByMe = q.acceptedBy && q.acceptedBy === user.id;
            const acceptedByOther = q.acceptedBy && q.acceptedBy !== user.id;
            return `
          <div class="list-row">
            <div class="list-leading"><span class="ms">${getCatIcon(q.cat)}</span></div>
            <div class="list-body">
              <div class="list-title">${escapeHtml(q.title)}</div>
              ${q.detail ? `<div class="quest-detail-line">${escapeHtml(q.detail)}</div>` : ""}
              <div class="list-sub">+${fmt(q.reward)}円</div>
              ${
                q.acceptedBy
                  ? `<span class="quest-progress-pill">${acceptedByMe ? "🏃 あなたが進行中" : `🏃 ${escapeHtml(acceptedUser ? acceptedUser.name : "家族")}が進行中`}</span>`
                  : ""
              }
            </div>
            <div class="quest-row-actions">
              ${
                isParent
                  ? `<button type="button" class="m3-btn-del-text" data-del-quest="${q.id}"><span class="ms">delete</span>削除</button>`
                  : alreadyApplied
                  ? `<button class="m3-btn-outlined m3-btn-sm" disabled>確認待ち</button>`
                  : acceptedByMe
                  ? `
                    <button type="button" class="m3-btn-filled m3-btn-sm" data-take-quest="${q.id}">完了を報告</button>
                    <button type="button" class="m3-text-btn" data-cancel-quest="${q.id}">やめる</button>
                  `
                  : acceptedByOther
                  ? `<button class="m3-btn-outlined m3-btn-sm" disabled>担当中</button>`
                  : `<button type="button" class="m3-btn-tonal m3-btn-sm" data-accept-quest="${q.id}">お手伝いを受ける</button>`
              }
            </div>
          </div>
        `;
          }
        )
        .join("");

      questEl.querySelectorAll("[data-accept-quest]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const q = state.quests.find((item) => item.id === btn.dataset.acceptQuest);
          if (!q) return;
          q.acceptedBy = user.id;
          q.acceptedAt = Date.now();
          await persistHouseToCloud();
          renderHome();
          showSnackbar(`「${q.title}」を受けました！終わったら「完了を報告」を押してね`);
        });
      });

      questEl.querySelectorAll("[data-cancel-quest]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const q = state.quests.find((item) => item.id === btn.dataset.cancelQuest);
          if (!q) return;
          delete q.acceptedBy;
          delete q.acceptedAt;
          await persistHouseToCloud();
          renderHome();
          showSnackbar(`「${q.title}」の担当を取り消しました`);
        });
      });

      questEl.querySelectorAll("[data-take-quest]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const q = state.quests.find((item) => item.id === btn.dataset.takeQuest);
          if (!q) return;
          activeApplyCat = q.cat;
          openApplySheet();
          pendingQuestId = q.id;
          document.getElementById("apply-title").value = q.title;
          setApplyAmount(q.reward);
          document.getElementById("apply-note").value = q.detail ? `${q.detail}\n完了しました！` : "お手伝い完了";
        });
      });

      questEl.querySelectorAll("[data-del-quest]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = state.quests.find((item) => item.id === btn.dataset.delQuest);
          const name = target ? `「${target.title}」` : "このお手伝い";
          askConfirmDelete("お手伝いを削除しますか？", `${name}をお手伝い一覧から削除します。`, async () => {
            state.quests = state.quests.filter((item) => item.id !== btn.dataset.delQuest);
            await persistHouseToCloud();
            renderAll();
            showSnackbar("お手伝いを削除しました");
          });
        });
      });
    }

    const recent = state.transactions
      .filter((tx) => (isParent ? true : tx.userId === user.id))
      .slice(0, 3);
    const recentEl = document.getElementById("home-recent-tx");
    recentEl.innerHTML =
      recent.length === 0
        ? `<div class="list-row"><div class="list-sub">まだ履歴がありません</div></div>`
        : recent.map((tx) => renderTxRow(tx, isParent)).join("");
    bindPhotoZoom(recentEl);
  }

  function hasTxProofPhoto(tx) {
    if (!tx) return false;
    if (tx.photo) return true;
    if (tx.cashoutId) {
      const co = state.cashouts.find((c) => c.id === tx.cashoutId);
      if (co && (co.placedPhoto || co.takenPhoto)) return true;
    }
    return false;
  }

  function renderTxRow(tx, showOwner) {
    const owner = state.users[tx.userId];
    const prefix = showOwner && owner ? `${escapeHtml(owner.name)}・` : "";
    const showProofBtn = hasTxProofPhoto(tx);
    return `
      <div class="list-row">
        <div class="list-leading"><span class="ms">${escapeHtml(tx.icon || "receipt")}</span></div>
        <div class="list-body">
          <div class="list-title">${escapeHtml(tx.title)}</div>
          <div class="list-sub">${prefix}${escapeHtml(tx.sub)}・${timeAgo(tx.createdAt)}</div>
          ${
            showProofBtn
              ? `<button type="button" class="tx-proof-pill" data-tx-proof="${escapeHtml(tx.id)}"><span class="ms">photo_camera</span>証拠写真を見る</button>`
              : ""
          }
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
      const others = Object.values(state.users).filter((u) => u.id !== currentUser().id);
      bonusSelect.innerHTML =
        others.length === 0
          ? `<option value="">贈る相手の家族がいません（招待コードで呼んでください）</option>`
          : others.map((u) => `<option value="${u.id}">${escapeHtml(u.name)}</option>`).join("");
      return;
    }

    document.querySelectorAll("#apply-cat-tabs .m3-chip").forEach((b) => {
      b.classList.toggle("active", b.dataset.cat === activeApplyCat);
    });

    const isReverse = activeApplyCat === "reverse";
    document.getElementById("apply-amount-label").textContent = isReverse ? "使う金額" : "希望金額";
    document.getElementById("reverse-note").classList.toggle("hidden", !isReverse);
    document.getElementById("btn-submit-apply").textContent = isReverse ? "お願いを送信" : "お手伝いを受ける";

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
      const pastReqs = state.requests.filter((r) => r.status === "approved" || r.status === "rejected");
      const activeCashouts = state.cashouts.filter((c) => c.status === "pending" || c.status === "placed" || c.status === "completed" || c.status === "rejected");
      const doneCashouts = activeCashouts.filter((c) => c.status === "completed" || c.status === "rejected");

      box.innerHTML = `
        <div class="adaptive-grid">
          <div class="col-main">
            <div class="section-header"><h2>申請（${pendingReqs.length}件）</h2></div>
            ${
              pendingReqs.length === 0
                ? `<div class="empty-box">未対応の申請はありません</div>`
                : pendingReqs.map(renderParentReqCard).join("")
            }
            ${
              pastReqs.length > 0
                ? `
              <div class="section-header" style="margin-top: 22px;">
                <h2>申請履歴（${pastReqs.length}件）</h2>
                <button type="button" class="m3-text-btn" data-clear-past-reqs="1">履歴をまとめて削除</button>
              </div>
              ${pastReqs.slice(0, 30).map(renderPastReqCard).join("")}
            `
                : ""
            }
          </div>
          <div class="col-side">
            <div class="section-header">
              <h2>お金をもらう・預ける（写真管理 ${activeCashouts.length}件）</h2>
              ${doneCashouts.length > 0 ? `<button type="button" class="m3-text-btn" data-clear-past-cashouts="1">完了済みを削除</button>` : ""}
            </div>
            ${
              activeCashouts.length === 0
                ? `<div class="empty-box">お金をもらう・預ける申請はまだありません</div>`
                : activeCashouts.slice(0, 20).map(renderParentCashoutCard).join("")
            }
          </div>
        </div>
      `;
      bindParentReviewEvents(box);
    } else {
      const myReqs = state.requests.filter((r) => r.fromId === user.id);
      const myPastReqs = myReqs.filter((r) => r.status === "approved" || r.status === "rejected");
      const myCashouts = state.cashouts.filter((c) => c.fromId === user.id);
      const myDoneCashouts = myCashouts.filter((c) => c.status === "completed" || c.status === "rejected");

      box.innerHTML = `
        <div class="adaptive-grid">
          <div class="col-main">
            <div class="section-header">
              <h2>自分の申請（${myReqs.length}件）</h2>
              ${myPastReqs.length > 0 ? `<button type="button" class="m3-text-btn" data-clear-past-reqs="1">完了済みを削除</button>` : ""}
            </div>
            ${
              myReqs.length === 0
                ? `<div class="empty-box">まだ申請がありません</div>`
                : myReqs.map(renderChildReqCard).join("")
            }
          </div>
          <div class="col-side">
            <div class="section-header" style="flex-wrap:wrap; gap:6px;">
              <h2>お金をもらう・預ける（写真管理 ${myCashouts.length}件）</h2>
              ${myDoneCashouts.length > 0 ? `<button type="button" class="m3-text-btn" data-clear-past-cashouts="1">完了済みを削除</button>` : ""}
            </div>
            <div class="req-btn-row" style="margin-bottom: 12px;">
              <button type="button" class="m3-btn-tonal m3-btn-sm" data-review-open-cashout="withdraw">
                <span class="ms" style="font-size:17px;">local_atm</span><span>親からお金をもらう</span>
              </button>
              <button type="button" class="m3-btn-outlined m3-btn-sm" data-review-open-cashout="deposit">
                <span class="ms" style="font-size:17px;">savings</span><span>親にお金を預ける</span>
              </button>
            </div>
            ${
              myCashouts.length === 0
                ? `<div class="empty-box">親からお金をもらうときも、親にお金を預けるときも、ここから証拠写真つきで管理できます📷</div>`
                : myCashouts.map(renderChildCashoutCard).join("")
            }
          </div>
        </div>
      `;
      bindChildReviewEvents(box);
    }
  }

  function renderPastReqCard(r) {
    const sender = state.users[r.fromId] || { name: "メンバー" };
    const statusLabel = { approved: "承認済み", rejected: "見送り" }[r.status] || "";
    const isReverse = r.cat === "reverse";
    return `
      <div class="req-item">
        <div class="req-top">
          <div>
            <div class="req-title">${escapeHtml(r.title)}</div>
            <div class="req-meta">${escapeHtml(sender.name)}・${getCatLabel(r.cat)}・${timeAgo(r.createdAt)}</div>
          </div>
          <div class="req-amount ${isReverse ? "" : "plus"}">${isReverse ? "-" : "+"}${fmt(r.finalAmount ?? r.amount)}円</div>
        </div>
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <span class="status-tag ${r.status}">${statusLabel}</span>
          <button type="button" class="m3-btn-del-text" data-del-req="${r.id}"><span class="ms">delete</span>削除</button>
        </div>
      </div>
    `;
  }

  function renderParentReqCard(r) {
    const sender = state.users[r.fromId] || { name: "メンバー" };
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

  function renderProofPairHtml(c) {
    if (!c.placedPhoto && !c.takenPhoto && !c.placedNote && !c.takenNote) return "";
    const isDeposit = c.kind === "deposit";
    const isDirect = c.kind === "direct";
    const firstLabel = isDirect
      ? "親子の現金証拠写真"
      : isDeposit
      ? "子どもが預ける現金（置きました）"
      : "親が置いた・渡した現金";
    const secondLabel = isDeposit
      ? "親が預かった・受け取った写真"
      : "子どもがもらった・受け取った写真";
    const boxes = [];
    if (c.placedPhoto || c.placedNote) {
      boxes.push(`
        <div class="proof-box">
          <div class="proof-label"><span class="ms">photo_camera</span>${firstLabel}</div>
          ${c.placedPhoto ? `<img src="${c.placedPhoto}" class="proof-img" data-open-proof-src="${c.id}:placed" alt="${firstLabel}" />` : ""}
          ${c.placedNote ? `<div class="proof-note">${escapeHtml(c.placedNote)}</div>` : ""}
        </div>
      `);
    }
    if (c.takenPhoto || c.takenNote) {
      boxes.push(`
        <div class="proof-box">
          <div class="proof-label"><span class="ms">verified</span>${secondLabel}</div>
          ${c.takenPhoto ? `<img src="${c.takenPhoto}" class="proof-img" data-open-proof-src="${c.id}:taken" alt="${secondLabel}" />` : ""}
          ${c.takenNote ? `<div class="proof-note">${escapeHtml(c.takenNote)}</div>` : ""}
        </div>
      `);
    }
    return `<div class="proof-pair">${boxes.join("")}</div>`;
  }

  function renderAtmStepTrack(status, kind = "withdraw") {
    if (status === "rejected" || kind === "direct") return "";
    if (kind === "deposit") {
      const d1 = "done";
      const d2 = status === "pending" ? "current" : "done";
      const d3 = status === "completed" ? "done" : "";
      return `
        <div class="atm-step-track">
          <div class="atm-step-chip ${d1}">① 預ける写真📷</div>
          <div class="atm-step-chip ${d2}">② 親が受取📷</div>
          <div class="atm-step-chip ${d3}">③ 口座へ入金</div>
        </div>
      `;
    }
    const s1 = status === "pending" ? "current" : "done";
    const s2 = status === "placed" ? "current" : status === "completed" ? "done" : "";
    const s3 = status === "completed" ? "done" : "";
    return `
      <div class="atm-step-track">
        <div class="atm-step-chip ${s1}">① もらう申請</div>
        <div class="atm-step-chip ${s2}">② 親が置く📷</div>
        <div class="atm-step-chip ${s3}">③ もらう写真📷</div>
      </div>
    `;
  }

  function renderParentCashoutCard(c) {
    const sender = state.users[c.fromId] || { name: "メンバー", balance: 0 };
    const isDeposit = c.kind === "deposit";
    const isDirect = c.kind === "direct";

    if (isDirect) {
      const isOut = c.directDir === "out";
      return `
        <div class="req-item">
          <div class="req-top">
            <div>
              <div class="req-title">${isOut ? "🏧 親からお金を渡しました（写真記録）" : "🏦 親がお金を預かりました（写真記録）"}</div>
              <div class="req-meta">${escapeHtml(sender.name)}・おうち口座 ${fmt(sender.balance)}円・${timeAgo(c.createdAt)}</div>
            </div>
            <div class="req-amount ${isOut ? "" : "plus"}">${isOut ? "-" : "+"}${fmt(c.amount)}円</div>
          </div>
          <div><span class="status-tag approved">証拠写真つき記録完了</span></div>
          ${c.memo ? `<div class="req-note">${escapeHtml(c.memo)}</div>` : ""}
          ${renderProofPairHtml(c)}
          <div class="req-card-footer"><button type="button" class="m3-btn-del-text" data-del-cashout="${c.id}"><span class="ms">delete</span>履歴を削除</button></div>
        </div>
      `;
    }

    const statusLabel = isDeposit
      ? {
          pending: `STEP 1：${sender.name}が預ける現金を置きました（受け取り写真を撮ってください）`,
          completed: "STEP 2：預かり完了（証拠写真2枚・おうち口座へ入金済み）",
          rejected: "見送り"
        }[c.status] || ""
      : {
          pending: "STEP 1：お金をもらう申請中（現金を置いて写真を撮ってください）",
          placed: "STEP 2：置きました（子どもの受取写真待ち）",
          completed: "STEP 3：受け渡し完了（証拠写真2枚あり）",
          rejected: "見送り"
        }[c.status] || "";

    const tagClass =
      c.status === "completed"
        ? "approved"
        : c.status === "placed" || (isDeposit && c.status === "pending")
        ? "negotiating"
        : "";

    const srcNote = isDeposit
      ? c.depositSource === "wallet"
        ? "・👛 財布の現金から預け入れ"
        : "・🧧 手元の現金を預け入れ"
      : "";

    return `
      <div class="req-item">
        <div class="req-top">
          <div>
            <div class="req-title">${isDeposit ? "🏦 親にお金を預ける（預かり）" : "🏧 親からお金をもらう（引き出し）"}</div>
            <div class="req-meta">${escapeHtml(sender.name)}・おうち口座 ${fmt(sender.balance)}円${srcNote}・${timeAgo(c.createdAt)}</div>
          </div>
          <div class="req-amount ${isDeposit ? "plus" : ""}">${isDeposit ? "+" : ""}${fmt(c.amount)}円</div>
        </div>
        <div><span class="status-tag ${tagClass}">${escapeHtml(statusLabel)}</span></div>
        ${renderAtmStepTrack(c.status, c.kind || "withdraw")}
        ${c.memo ? `<div class="req-note">${escapeHtml(c.memo)}</div>` : ""}
        ${renderProofPairHtml(c)}
        ${
          c.status === "pending"
            ? isDeposit
              ? `
            <div class="req-btn-row">
              <button class="m3-btn-filled m3-btn-sm" data-open-deposit-taken="${c.id}">
                <span class="ms" style="font-size:18px;">photo_camera</span><span>受け取りました（写真→口座へ入金）</span>
              </button>
              <button class="m3-btn-outlined m3-btn-sm" data-reject-cashout="${c.id}">見送り</button>
            </div>
          `
              : `
            <div class="req-btn-row">
              <button class="m3-btn-filled m3-btn-sm" data-open-placed="${c.id}">
                <span class="ms" style="font-size:18px;">photo_camera</span><span>現金を置きました（写真を撮る）</span>
              </button>
              <button class="m3-btn-outlined m3-btn-sm" data-reject-cashout="${c.id}">見送り</button>
            </div>
          `
            : c.status === "completed" || c.status === "rejected"
            ? `<div class="req-card-footer"><button type="button" class="m3-btn-del-text" data-del-cashout="${c.id}"><span class="ms">delete</span>履歴を削除</button></div>`
            : ""
        }
      </div>
    `;
  }

  function renderChildCashoutCard(c) {
    const isDeposit = c.kind === "deposit";
    const isDirect = c.kind === "direct";

    if (isDirect) {
      const isOut = c.directDir === "out";
      return `
        <div class="req-item">
          <div class="req-top">
            <div>
              <div class="req-title">${isOut ? "🏧 親からお金をもらいました" : "🏦 親にお金を預けました"}</div>
              <div class="req-meta">${timeAgo(c.createdAt)}${c.memo ? `・${escapeHtml(c.memo)}` : ""}</div>
            </div>
            <div class="req-amount ${isOut ? "" : "plus"}">${isOut ? "-" : "+"}${fmt(c.amount)}円</div>
          </div>
          <div><span class="status-tag approved">証拠写真つき記録完了</span></div>
          ${renderProofPairHtml(c)}
          <div class="req-card-footer"><button type="button" class="m3-btn-del-text" data-del-cashout="${c.id}"><span class="ms">delete</span>履歴を削除</button></div>
        </div>
      `;
    }

    const statusLabel = isDeposit
      ? {
          pending: "STEP 1：あなたが現金の写真を送りました（親の受取写真待ち）",
          completed: "STEP 2：親が受け取りました！おうち口座へ入金完了",
          rejected: "見送り"
        }[c.status] || ""
      : {
          pending: "STEP 1：親が現金を準備中",
          placed: "STEP 2：親が現金を置きました！写真を撮って受け取ってね",
          completed: "STEP 3：もらいました！財布の現金へ移動完了",
          rejected: "見送り"
        }[c.status] || "";

    const tagClass = c.status === "completed" ? "approved" : c.status === "placed" ? "negotiating" : "";
    return `
      <div class="req-item">
        <div class="req-top">
          <div>
            <div class="req-title">${isDeposit ? "🏦 親にお金を預ける" : "🏧 親からお金をもらう"}</div>
            <div class="req-meta">${timeAgo(c.createdAt)}${c.memo ? `・${escapeHtml(c.memo)}` : ""}</div>
          </div>
          <div class="req-amount ${isDeposit ? "plus" : ""}">${isDeposit ? "+" : ""}${fmt(c.amount)}円</div>
        </div>
        <div><span class="status-tag ${tagClass}">${escapeHtml(statusLabel)}</span></div>
        ${renderAtmStepTrack(c.status, c.kind || "withdraw")}
        ${renderProofPairHtml(c)}
        ${
          !isDeposit && c.status === "placed"
            ? `
          <div class="req-btn-row">
            <button class="m3-btn-filled m3-btn-sm" data-open-taken="${c.id}">
              <span class="ms" style="font-size:18px;">photo_camera</span><span>もらいました（写真→財布へ移動）</span>
            </button>
          </div>
        `
            : c.status === "pending"
            ? `<div class="req-card-footer"><button type="button" class="m3-btn-del-text" data-cancel-cashout="${c.id}"><span class="ms">close</span>${isDeposit ? "預ける申請を取り消す" : "もらう申請を取り消す"}</button></div>`
            : c.status === "completed" || c.status === "rejected"
            ? `<div class="req-card-footer"><button type="button" class="m3-btn-del-text" data-del-cashout="${c.id}"><span class="ms">delete</span>履歴を削除</button></div>`
            : ""
        }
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
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <span class="status-tag ${r.status}">${statusLabel}</span>
          <button type="button" class="m3-btn-del-text" data-del-req="${r.id}"><span class="ms">delete</span>削除</button>
        </div>
        ${r.note ? `<div class="req-note">${escapeHtml(r.note)}</div>` : ""}
        ${r.photo ? `<img src="${r.photo}" class="req-photo-thumb" data-open-photo="${r.id}" alt="添付写真" />` : ""}
        ${
          r.status === "negotiating" && r.negotiation
            ? `
            <div class="neg-box">
              <strong>提案金額：${fmt(r.negotiation.proposedAmount)}円</strong><br />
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

  async function approveRequest(reqId, bonus = 0) {
    const req = state.requests.find((r) => r.id === reqId);
    if (!req) return;
    const child = state.users[req.fromId];
    const approver = currentUser();
    if (!child) return;

    if (req.cat === "reverse") {
      if (child.balance < req.amount) {
        showSnackbar(`${child.name}の残高が不足しています`);
        return;
      }
      child.balance -= req.amount;
      approver.balance += req.amount;
      req.status = "approved";
      req.finalAmount = req.amount;
      addTransaction(child.id, "out", "volunteer_activism", req.title, "お願い承認", req.amount);
      addTransaction(approver.id, "in", "volunteer_activism", `${child.name}のお願い`, req.title, req.amount);
      playCoinSound();
      showSnackbar(`${child.name}のお願いを引き受けました`);
    } else {
      const total = req.amount + bonus;
      child.balance += total;
      child.totalEarned += total;
      req.status = "approved";
      req.finalAmount = total;
      // 募集リクエストが残っていれば自動削除
      state.quests = state.quests.filter(
        (q) => !(q.id === req.questId || (q.title === req.title && q.reward === req.amount))
      );
      addTransaction(
        child.id,
        "in",
        getCatIcon(req.cat),
        req.title,
        bonus > 0 ? `${approver.name}承認・ボーナス+${bonus}円` : `${approver.name}承認`,
        total
      );
      playCoinSound();
      showSnackbar(`${child.name}に +${fmt(total)}円 付与しました`);
    }
    await persistHouseToCloud();
    renderAll();
  }

  function bindParentReviewEvents(box) {
    box.querySelectorAll("[data-approve]").forEach((b) => b.addEventListener("click", () => approveRequest(b.dataset.approve, 0)));
    box.querySelectorAll("[data-bonus]").forEach((b) => b.addEventListener("click", () => approveRequest(b.dataset.bonus, 50)));
    box.querySelectorAll("[data-reject]").forEach((b) =>
      b.addEventListener("click", async () => {
        const req = state.requests.find((r) => r.id === b.dataset.reject);
        if (!req) return;
        req.status = "rejected";
        await persistHouseToCloud();
        renderAll();
        showSnackbar("見送りにしました");
      })
    );
    box.querySelectorAll("[data-negotiate]").forEach((b) =>
      b.addEventListener("click", () => openNegotiateModal(b.dataset.negotiate, "parent"))
    );
    box.querySelectorAll("[data-open-placed]").forEach((b) =>
      b.addEventListener("click", () => openCashProofSheet(b.dataset.openPlaced, "placed"))
    );
    box.querySelectorAll("[data-open-deposit-taken]").forEach((b) =>
      b.addEventListener("click", () => openCashProofSheet(b.dataset.openDepositTaken, "deposit_taken"))
    );
    box.querySelectorAll("[data-reject-cashout]").forEach((b) =>
      b.addEventListener("click", async () => {
        const co = state.cashouts.find((c) => c.id === b.dataset.rejectCashout);
        if (!co) return;
        co.status = "rejected";
        await persistHouseToCloud();
        renderAll();
        showSnackbar("申請を見送りました");
      })
    );
    bindReviewDeleteEvents(box, true);
    bindPhotoZoom(box);
  }

  function bindChildReviewEvents(box) {
    box.querySelectorAll("[data-review-open-cashout]").forEach((b) =>
      b.addEventListener("click", () => openCashoutSheet(b.dataset.reviewOpenCashout || "withdraw"))
    );
    box.querySelectorAll("[data-open-taken]").forEach((b) =>
      b.addEventListener("click", () => openCashProofSheet(b.dataset.openTaken, "taken"))
    );
    box.querySelectorAll("[data-cancel-cashout]").forEach((b) =>
      b.addEventListener("click", () => {
        const co = state.cashouts.find((c) => c.id === b.dataset.cancelCashout);
        if (!co || co.status !== "pending") return;
        const isDep = co.kind === "deposit";
        askConfirmDelete(
          isDep ? "預ける申請を取り消しますか？" : "もらう申請を取り消しますか？",
          `${fmt(co.amount)}円の${isDep ? "「親にお金を預ける」" : "「親からお金をもらう」"}申請を取り消します。`,
          async () => {
            state.cashouts = state.cashouts.filter((c) => c.id !== co.id);
            await persistHouseToCloud();
            renderAll();
            showSnackbar("申請を取り消しました");
          }
        );
      })
    );
    box.querySelectorAll("[data-accept-neg]").forEach((b) =>
      b.addEventListener("click", async () => {
        const req = state.requests.find((r) => r.id === b.dataset.acceptNeg);
        if (!req || !req.negotiation) return;
        const agreed = req.negotiation.proposedAmount;
        const child = state.users[req.fromId];
        if (!child) return;
        child.balance += agreed;
        child.totalEarned += agreed;
        req.status = "approved";
        req.finalAmount = agreed;
        state.quests = state.quests.filter(
          (q) => !(q.id === req.questId || (q.title === req.title && q.reward === req.amount))
        );
        addTransaction(child.id, "in", getCatIcon(req.cat), req.title, "交渉成立・おうち口座へ入金", agreed);
        await persistHouseToCloud();
        playCoinSound();
        renderAll();
        showSnackbar(`交渉成立！+${fmt(agreed)}円 がおうち口座に入りました`);
      })
    );
    box.querySelectorAll("[data-counter-neg]").forEach((b) =>
      b.addEventListener("click", () => openNegotiateModal(b.dataset.counterNeg, "child"))
    );
    bindReviewDeleteEvents(box, false);
    bindPhotoZoom(box);
  }

  function bindReviewDeleteEvents(box, isParent) {
    const uidMe = currentUser().id;
    box.querySelectorAll("[data-del-req]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.dataset.delReq;
        const hit = state.requests.find((r) => r.id === id);
        const label = hit ? `「${hit.title}」` : "この申請履歴";
        askConfirmDelete("申請履歴を削除しますか？", `${label}を削除します。この操作は取り消せません。`, async () => {
          state.requests = state.requests.filter((r) => r.id !== id);
          await persistHouseToCloud();
          renderAll();
          showSnackbar("申請履歴を削除しました");
        });
      })
    );
    box.querySelectorAll("[data-del-cashout]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.dataset.delCashout;
        const hit = state.cashouts.find((c) => c.id === id);
        const label = hit ? `${fmt(hit.amount)}円の現金受け取り履歴` : "この現金受け取り履歴";
        askConfirmDelete("履歴を削除しますか？", `${label}を削除します。この操作は取り消せません。`, async () => {
          state.cashouts = state.cashouts.filter((c) => c.id !== id);
          await persistHouseToCloud();
          renderAll();
          showSnackbar("現金受け取り履歴を削除しました");
        });
      })
    );
    box.querySelectorAll("[data-clear-past-reqs]").forEach((b) =>
      b.addEventListener("click", () => {
        askConfirmDelete("完了済みの申請履歴を削除しますか？", "承認済み・見送りの申請履歴をすべて削除します。この操作は取り消せません。", async () => {
          state.requests = state.requests.filter((r) => {
            const isDone = r.status === "approved" || r.status === "rejected";
            if (!isDone) return true;
            return isParent ? false : r.fromId !== uidMe;
          });
          await persistHouseToCloud();
          renderAll();
          showSnackbar("完了済みの申請履歴をまとめて削除しました");
        });
      })
    );
    box.querySelectorAll("[data-clear-past-cashouts]").forEach((b) =>
      b.addEventListener("click", () => {
        askConfirmDelete("完了済みの履歴を削除しますか？", "完了済み・見送りの現金受け取り履歴をすべて削除します。この操作は取り消せません。", async () => {
          state.cashouts = state.cashouts.filter((c) => {
            const isDone = c.status === "completed" || c.status === "rejected";
            if (!isDone) return true;
            return isParent ? false : c.fromId !== uidMe;
          });
          await persistHouseToCloud();
          renderAll();
          showSnackbar("完了済みの現金受け取り履歴を削除しました");
        });
      })
    );
  }

  /* ==================== 家の計画表（旅行・イベント） ==================== */
  const PLAN_CAT_META = {
    travel: { emoji: "✈️", label: "旅行" },
    outing: { emoji: "🚗", label: "おでかけ" },
    event: { emoji: "🎂", label: "イベント" },
    home: { emoji: "🏠", label: "家の予定" }
  };

  function getPlanCountdown(startDateStr, endDateStr) {
    if (!startDateStr) return { text: "日程未定", past: false };
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [sy, sm, sd] = startDateStr.split("-").map(Number);
    const start = new Date(sy, (sm || 1) - 1, sd || 1);
    const diffStart = Math.round((start - today) / 86400000);
    if (diffStart > 0) return { text: `あと${diffStart}日`, past: false };
    if (diffStart === 0) return { text: "今日！", past: false };
    if (endDateStr) {
      const [ey, em, ed] = endDateStr.split("-").map(Number);
      const end = new Date(ey, (em || 1) - 1, ed || 1);
      if (today <= end) return { text: "開催中！", past: false };
    }
    return { text: "終了", past: true };
  }

  function formatMdDate(dateStr) {
    if (!dateStr) return "";
    const parts = String(dateStr).split("-").map(Number);
    if (parts.length < 3 || !parts[1] || !parts[2]) return dateStr;
    return `${parts[1]}月${parts[2]}日`;
  }

  function renderPlanTab() {
    const listEl = document.getElementById("plan-list");
    if (!listEl) return;
    const plans = Array.isArray(state.plans) ? [...state.plans] : [];
    plans.sort((a, b) => (a.startDate || "9999-99-99").localeCompare(b.startDate || "9999-99-99"));

    if (plans.length === 0) {
      listEl.innerHTML = `<div class="empty-box">まだ計画がありません。「計画を作る」から日程・予算・タイトルを入れて作ってみましょう！</div>`;
      return;
    }

    listEl.innerHTML = plans
      .map((p) => {
        const cat = PLAN_CAT_META[p.cat] || PLAN_CAT_META.travel;
        const cd = getPlanCountdown(p.startDate, p.endDate);
        const startMd = formatMdDate(p.startDate);
        const endMd = formatMdDate(p.endDate);
        const dateText =
          startMd && endMd && p.endDate !== p.startDate
            ? `${startMd}〜${endMd}`
            : startMd || "日程未定";
        const cards = Array.isArray(p.cards) ? p.cards : [];
        const totalCost = cards.reduce((sum, c) => sum + (Number(c.cost) || 0), 0);
        const budget = Number(p.budget) || 0;
        const remaining = budget - totalCost;
        const myUid = state.auth.uid || state.currentUserId;
        const planKbHidden =
          (p.kbShareMode === "private" && p.kbOwnerUid && p.kbOwnerUid !== myUid) ||
          (p.kbShareMode === "custom" &&
            p.kbOwnerUid &&
            p.kbOwnerUid !== myUid &&
            Array.isArray(p.kbExcludedUids) &&
            p.kbExcludedUids.includes(myUid));

        return `
          <div class="plan-card">
            <div class="plan-card-top">
              <div style="min-width:0;">
                <div class="plan-badges">
                  <span class="plan-cat-pill">${cat.emoji} ${cat.label}</span>
                  <span class="plan-countdown ${cd.past ? "past" : ""}">${cd.text}</span>
                </div>
                <div class="plan-title">${escapeHtml(p.title)}</div>
              </div>
              <div class="plan-actions">
                <button type="button" class="m3-icon-btn" data-edit-plan="${p.id}" title="計画を編集"><span class="ms">edit</span></button>
                <button type="button" class="m3-icon-btn member-del-btn" data-del-plan="${p.id}" title="計画を削除"><span class="ms">delete</span></button>
              </div>
            </div>

            <div class="plan-summary-bar">
              <span>📅 ${escapeHtml(dateText)}</span>
              <span>💰 予算 ${fmt(budget)}円</span>
              ${
                totalCost > 0
                  ? `<span class="plan-budget-rem ${budget > 0 && remaining < 0 ? "over" : ""}">予定合計 ${fmt(totalCost)}円${budget > 0 ? `（残り ${fmt(remaining)}円）` : ""}</span>`
                  : ""
              }
            </div>
            ${
              budget > 0
                ? `
              <div class="plan-budget-meter">
                <div class="m3-progress-track">
                  <div class="m3-progress-bar" style="width:${Math.min(100, Math.round((totalCost / budget) * 100))}%; background:${remaining < 0 ? "var(--md-danger)" : "var(--md-primary)"};"></div>
                </div>
              </div>
            `
                : ""
            }

            <div class="plan-subcards-wrap">
              <div class="plan-subcards-head">
                <span>スケジュールカード（${cards.length}件）</span>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <button type="button" class="m3-btn-outlined m3-btn-sm" data-sync-plan-kb="${p.id}">
                    <span class="ms" style="font-size:16px;">${planKbHidden ? "lock" : "calculate"}</span><span>家計簿で開く</span>
                  </button>
                  <button type="button" class="m3-btn-tonal m3-btn-sm" data-add-plan-card="${p.id}">
                    <span class="ms" style="font-size:17px;">add</span><span>カードを追加</span>
                  </button>
                </div>
              </div>
              ${
                cards.length === 0
                  ? `<div class="list-sub" style="padding: 8px 4px;">まだカードがありません。「＋ カードを追加」から予定や行き先をどんどん追加できます！</div>`
                  : cards
                      .map(
                        (c, idx) => `
                      <div class="plan-subcard">
                        <div class="plan-subcard-top">
                          <div class="plan-subcard-row">
                            <span class="plan-step-num">${idx + 1}</span>
                            <div style="min-width:0; flex:1;">
                              <div class="plan-subcard-meta" style="margin-bottom:4px;">
                                ${c.time ? `<span class="plan-subcard-time">${escapeHtml(c.time)}</span>` : ""}
                                ${c.place ? `<span>📍 ${escapeHtml(c.place)}</span>` : ""}
                                ${Number(c.cost) > 0 ? `<span class="plan-subcard-cost">¥${fmt(c.cost)}</span>` : ""}
                              </div>
                              <div class="plan-subcard-title">${escapeHtml(c.title)}</div>
                            </div>
                          </div>
                          <div class="plan-subcard-actions">
                            ${idx > 0 ? `<button type="button" class="m3-icon-btn" data-move-pc="${p.id}:${idx}:-1" title="上へ"><span class="ms">arrow_upward</span></button>` : ""}
                            ${idx < cards.length - 1 ? `<button type="button" class="m3-icon-btn" data-move-pc="${p.id}:${idx}:1" title="下へ"><span class="ms">arrow_downward</span></button>` : ""}
                            <button type="button" class="m3-icon-btn" data-edit-pc="${p.id}:${c.id}" title="編集"><span class="ms">edit</span></button>
                            <button type="button" class="m3-icon-btn member-del-btn" data-del-pc="${p.id}:${c.id}" title="削除"><span class="ms">delete</span></button>
                          </div>
                        </div>
                        ${c.memo ? `<div class="plan-subcard-memo">${escapeHtml(c.memo)}</div>` : ""}
                      </div>
                    `
                      )
                      .join("")
              }
            </div>
          </div>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-edit-plan]").forEach((btn) => {
      btn.addEventListener("click", () => openPlanSheet(btn.dataset.editPlan));
    });
    listEl.querySelectorAll("[data-del-plan]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.dataset.delPlan;
        const target = state.plans.find((p) => p.id === pid);
        const name = target ? `「${target.title}」` : "この計画";
        askConfirmDelete("計画を削除しますか？", `計画${name}と中のスケジュールカード・連動する計画家計簿ノートをすべて削除します。`, async () => {
          state.plans = state.plans.filter((p) => p.id !== pid);
          const kbId = `kb_plan_${pid}`;
          if (Array.isArray(state.sharedKakeiboNotes)) {
            state.sharedKakeiboNotes = state.sharedKakeiboNotes.filter((n) => n.id !== kbId);
          }
          kakeiboNotes = kakeiboNotes.filter((n) => n.id !== kbId);
          saveKakeiboNotes();
          await persistHouseToCloud();
          renderAll();
          showSnackbar("計画を削除しました");
        });
      });
    });
    listEl.querySelectorAll("[data-add-plan-card]").forEach((btn) => {
      btn.addEventListener("click", () => openPlanCardSheet(btn.dataset.addPlanCard, ""));
    });
    listEl.querySelectorAll("[data-sync-plan-kb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const plan = state.plans.find((p) => p.id === btn.dataset.syncPlanKb);
        if (!plan) return;
        syncPlanToKakeibo(plan, true);
      });
    });
    listEl.querySelectorAll("[data-edit-pc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [pid, cid] = btn.dataset.editPc.split(":");
        openPlanCardSheet(pid, cid);
      });
    });
    listEl.querySelectorAll("[data-del-pc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [pid, cid] = btn.dataset.delPc.split(":");
        const plan = state.plans.find((p) => p.id === pid);
        if (!plan || !Array.isArray(plan.cards)) return;
        const card = plan.cards.find((c) => c.id === cid);
        const name = card ? `「${card.title}」` : "このカード";
        askConfirmDelete("カードを削除しますか？", `スケジュールカード${name}を削除します。`, async () => {
          plan.cards = plan.cards.filter((c) => c.id !== cid);
          await persistHouseToCloud();
          renderPlanTab();
          showSnackbar("カードを削除しました");
        });
      });
    });
    listEl.querySelectorAll("[data-move-pc]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const [pid, idxStr, dirStr] = btn.dataset.movePc.split(":");
        const idx = Number(idxStr);
        const dir = Number(dirStr);
        const plan = state.plans.find((p) => p.id === pid);
        if (!plan || !Array.isArray(plan.cards)) return;
        const target = idx + dir;
        if (target < 0 || target >= plan.cards.length) return;
        const [moved] = plan.cards.splice(idx, 1);
        plan.cards.splice(target, 0, moved);
        await persistHouseToCloud();
        renderPlanTab();
      });
    });
  }

  function openPlanSheet(editPlanId = "") {
    const existing = editPlanId ? state.plans.find((p) => p.id === editPlanId) : null;
    document.getElementById("plan-edit-id").value = existing ? existing.id : "";
    document.getElementById("plan-sheet-title").textContent = existing ? "計画を編集" : "計画を作る";
    document.getElementById("plan-cat").value = existing ? (existing.cat || "travel") : "travel";
    document.getElementById("plan-title").value = existing ? (existing.title || "") : "";
    const todayStr = new Date().toISOString().slice(0, 10);
    document.getElementById("plan-start").value = existing ? (existing.startDate || todayStr) : todayStr;
    document.getElementById("plan-end").value = existing ? (existing.endDate || "") : "";
    document.getElementById("plan-budget").value = existing && existing.budget ? String(existing.budget) : "";
    document.getElementById("sheet-plan").classList.remove("hidden");
  }

  function openPlanCardSheet(planId, cardId = "") {
    const plan = state.plans.find((p) => p.id === planId);
    if (!plan) return;
    const existing = cardId && Array.isArray(plan.cards) ? plan.cards.find((c) => c.id === cardId) : null;
    document.getElementById("pc-plan-id").value = planId;
    document.getElementById("pc-card-id").value = existing ? existing.id : "";
    document.getElementById("plan-card-sheet-title").textContent = existing ? "カードを編集" : "カードを追加";
    document.getElementById("pc-title").value = existing ? (existing.title || "") : "";
    document.getElementById("pc-time").value = existing ? (existing.time || "") : "";
    document.getElementById("pc-cost").value = existing && existing.cost ? String(existing.cost) : "";
    document.getElementById("pc-place").value = existing ? (existing.place || "") : "";
    document.getElementById("pc-memo").value = existing ? (existing.memo || "") : "";
    const syncKbChk = document.getElementById("pc-sync-kb");
    if (syncKbChk) syncKbChk.checked = true;
    document.getElementById("sheet-plan-card").classList.remove("hidden");
  }

  async function syncPlanToKakeibo(plan, openTab = false) {
    if (!plan) return;
    loadKakeiboNotes();
    const noteId = `kb_plan_${plan.id}`;
    const noteTitle = `計画：${plan.title}`;
    const lines = [];
    const budget = Number(plan.budget) || 0;
    if (budget > 0) {
      lines.push(`予算 +${budget}`);
    }
    const cards = Array.isArray(plan.cards) ? plan.cards : [];
    cards.forEach((c) => {
      const cost = Number(c.cost) || 0;
      if (cost > 0) {
        const label = [c.title, c.place].filter(Boolean).join(" ").trim() || "予定";
        lines.push(`${label} ${cost}`);
      }
    });
    const content = lines.join("\n");

    // 計画表から作る家計簿ノート（すでに「自分だけ」設定なら絶対に再共有しない）
    const myUid = state.auth.uid || currentUser().id;
    const isPlanKbPrivate = plan.kbShareMode === "private";
    const isPlanKbBlockedForMe =
      (plan.kbShareMode === "private" && plan.kbOwnerUid && plan.kbOwnerUid !== myUid) ||
      (plan.kbShareMode === "custom" &&
        plan.kbOwnerUid &&
        plan.kbOwnerUid !== myUid &&
        Array.isArray(plan.kbExcludedUids) &&
        plan.kbExcludedUids.includes(myUid));

    if (isPlanKbBlockedForMe) {
      if (openTab) {
        const msgEl = document.getElementById("no-access-message");
        if (msgEl) {
          msgEl.textContent = `計画「${plan.title}」の家計簿は非公開（または閲覧制限）に設定されているため、アクセス権がありません。`;
        }
        document.getElementById("modal-no-access").classList.remove("hidden");
      }
      return;
    }

    if (!Array.isArray(state.sharedKakeiboNotes)) state.sharedKakeiboNotes = [];
    let sharedTarget = state.sharedKakeiboNotes.find((n) => n.id === noteId);
    let localTarget = kakeiboNotes.find((n) => n.id === noteId);

    if (isPlanKbPrivate || (localTarget && !sharedTarget)) {
      // 「自分だけ」設定：ローカルのみ作成・更新（クラウドへ共有しない）
      if (localTarget) {
        localTarget.title = noteTitle;
        localTarget.content = content;
        localTarget.updatedAt = Date.now();
      } else {
        kakeiboNotes.push({
          id: noteId,
          title: noteTitle,
          content,
          updatedAt: Date.now()
        });
      }
      saveKakeiboNotes();
    } else if (sharedTarget) {
      sharedTarget.title = noteTitle;
      sharedTarget.content = content;
      sharedTarget.updatedAt = Date.now();
      await persistHouseToCloud();
    } else {
      sharedTarget = {
        id: noteId,
        kind: "kb_note",
        title: noteTitle,
        content,
        ownerUid: myUid,
        shareMode: plan.kbShareMode || "family",
        excludedUids: Array.isArray(plan.kbExcludedUids) ? plan.kbExcludedUids : [],
        updatedAt: Date.now()
      };
      state.sharedKakeiboNotes.push(sharedTarget);
      await persistHouseToCloud();
    }

    if (openTab) {
      selectedKakeiboNoteId = noteId;
      renderKakeiboTab();
      switchTab("tab-kakeibo");
      showSnackbar(
        isPlanKbPrivate
          ? `「${plan.title}」を自分だけの家計簿ノートで開きました`
          : `「${plan.title}」を家族共有の家計簿ノートに連携しました！`
      );
    } else {
      renderKakeiboTab();
    }
  }

  function openPhotoModal(src, title = "証拠写真") {
    if (!src) return;
    const titleEl = document.getElementById("modal-photo-title");
    const imgEl = document.getElementById("modal-photo-img");
    const pairEl = document.getElementById("modal-photo-pair");
    if (titleEl) titleEl.textContent = title;
    if (pairEl) {
      pairEl.innerHTML = "";
      pairEl.classList.add("hidden");
    }
    if (imgEl) {
      imgEl.src = src;
      imgEl.classList.remove("hidden");
    }
    document.getElementById("modal-photo").classList.remove("hidden");
  }

  function openProofPairModal(co) {
    if (!co) return;
    const isDeposit = co.kind === "deposit";
    const isDirect = co.kind === "direct";
    const cards = [];
    if (co.placedPhoto) {
      const lbl = isDirect
        ? "親子の現金証拠写真"
        : isDeposit
        ? "① 子どもが預ける現金（置きました）"
        : "① 親が置いた・渡した現金";
      cards.push(`
        <div class="modal-proof-card">
          <div class="modal-proof-head"><span class="ms" style="font-size:16px;">photo_camera</span>${lbl}</div>
          <img src="${co.placedPhoto}" alt="${lbl}" />
          ${co.placedNote ? `<div class="modal-proof-note">${escapeHtml(co.placedNote)}</div>` : ""}
        </div>
      `);
    }
    if (co.takenPhoto) {
      const lbl = isDeposit ? "② 親が受け取った・預かった写真" : "② 子どもがもらった・受け取った写真";
      cards.push(`
        <div class="modal-proof-card">
          <div class="modal-proof-head"><span class="ms" style="font-size:16px;">verified</span>${lbl}</div>
          <img src="${co.takenPhoto}" alt="${lbl}" />
          ${co.takenNote ? `<div class="modal-proof-note">${escapeHtml(co.takenNote)}</div>` : ""}
        </div>
      `);
    }
    if (cards.length === 0) return;

    const titleEl = document.getElementById("modal-photo-title");
    const imgEl = document.getElementById("modal-photo-img");
    const pairEl = document.getElementById("modal-photo-pair");
    if (titleEl) {
      titleEl.textContent = isDeposit
        ? `🏦 親にお金を預ける（${fmt(co.amount)}円・証拠写真）`
        : isDirect
        ? `📷 親子の現金やり取り（${fmt(co.amount)}円・証拠写真）`
        : `🏧 親からお金をもらう（${fmt(co.amount)}円・証拠写真）`;
    }
    if (imgEl) imgEl.classList.add("hidden");
    if (pairEl) {
      pairEl.innerHTML = cards.join("");
      pairEl.classList.remove("hidden");
    }
    document.getElementById("modal-photo").classList.remove("hidden");
  }

  function bindPhotoZoom(container) {
    if (!container) return;
    container.querySelectorAll("[data-open-photo]").forEach((img) => {
      img.addEventListener("click", () => {
        const req = state.requests.find((r) => r.id === img.dataset.openPhoto);
        if (!req || !req.photo) return;
        openPhotoModal(req.photo, "添付写真");
      });
    });
    container.querySelectorAll("[data-open-proof-src]").forEach((img) => {
      img.addEventListener("click", () => {
        const [coId, kind] = img.dataset.openProofSrc.split(":");
        const co = state.cashouts.find((c) => c.id === coId);
        if (!co) return;
        if (co.placedPhoto && co.takenPhoto) {
          openProofPairModal(co);
          return;
        }
        const src = kind === "placed" ? co.placedPhoto : co.takenPhoto;
        if (!src) return;
        openPhotoModal(src, "証拠写真");
      });
    });
    container.querySelectorAll("[data-tx-proof]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tx = state.transactions.find((t) => t.id === btn.dataset.txProof);
        if (!tx) return;
        if (tx.cashoutId) {
          const co = state.cashouts.find((c) => c.id === tx.cashoutId);
          if (co && (co.placedPhoto || co.takenPhoto)) {
            openProofPairModal(co);
            return;
          }
        }
        if (tx.photo) {
          openPhotoModal(tx.photo, `証拠写真（${tx.title}）`);
        }
      });
    });
  }

  function openCashProofSheet(cashoutId, action) {
    const co = state.cashouts.find((c) => c.id === cashoutId);
    if (!co) return;
    const sender = state.users[co.fromId] || { name: "子ども" };
    pendingCashProofPhoto = null;
    document.getElementById("cash-proof-id").value = co.id;
    document.getElementById("cash-proof-action").value = action;
    document.getElementById("cash-proof-photo").value = "";
    document.getElementById("cash-proof-preview-wrap").classList.add("hidden");
    document.getElementById("cash-proof-note").value = "";

    if (action === "placed") {
      document.getElementById("cash-proof-title").textContent = "📷 現金を置きました（証拠写真）";
      document.getElementById("cash-proof-desc").textContent = `${sender.name}に渡す ${fmt(co.amount)}円 の現金を置いた（渡した）写真を撮って記録します`;
      document.getElementById("cash-proof-note").placeholder = "例：リビングの机の上に置いたよ";
      document.getElementById("btn-submit-cash-proof").textContent = "置きました（証拠写真を送信）";
    } else if (action === "deposit_taken") {
      document.getElementById("cash-proof-title").textContent = "📷 現金を受け取りました（預かり証拠写真）";
      document.getElementById("cash-proof-desc").textContent = `${sender.name}から預かる ${fmt(co.amount)}円 を受け取った写真を撮ると、おうち口座に自動入金されます`;
      document.getElementById("cash-proof-note").placeholder = "例：たしかに預かりました！おうち口座に入れたよ";
      document.getElementById("btn-submit-cash-proof").textContent = "受け取りました（おうち口座へ入金）";
    } else {
      document.getElementById("cash-proof-title").textContent = "📷 現金をもらいました（証拠写真）";
      document.getElementById("cash-proof-desc").textContent = `親から ${fmt(co.amount)}円 の現金を受け取った写真を撮ると、財布の現金へ自動移動します`;
      document.getElementById("cash-proof-note").placeholder = "例：ちゃんと受け取ったよ！ありがとう";
      document.getElementById("btn-submit-cash-proof").textContent = "もらいました（受け取り完了）";
    }
    document.getElementById("sheet-cash-proof").classList.remove("hidden");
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

  /* ==================== 家計簿エンジン（和田ホームシステム KakeiboEngine 完全移植） ==================== */
  const KakeiboEngine = (() => {
    function normalize(s) {
      let out = "";
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        const code = ch.charCodeAt(0);
        if (code >= 0xff10 && code <= 0xff19) {
          out += String.fromCharCode(0x30 + (code - 0xff10));
        } else if (ch === "＋") {
          out += "+";
        } else if (ch === "－" || ch === "−" || ch === "ー") {
          out += "-";
        } else if (ch === "×" || ch === "＊") {
          out += "*";
        } else if (ch === "÷" || ch === "／") {
          out += "/";
        } else if (ch === "（") {
          out += "(";
        } else if (ch === "）") {
          out += ")";
        } else if (ch === "．") {
          out += ".";
        } else if (ch === "％") {
          out += "%";
        } else if (ch === "＄") {
          out += "$";
        } else if (ch === "　") {
          out += " ";
        } else if (ch === "¥" || ch === "￥" || ch === "円" || ch === ",") {
          continue;
        } else {
          out += ch;
        }
      }
      return out;
    }

    function splitMemoAndExpression(line) {
      const clean = line.replace(/=+$/, "").trim();
      const exprRegex = /([+\-(]?\s*(?:\$\d+|\d+(?:\.\d+)?)(?:\s*[+\-*/%]\s*(?:\(?\s*(?:\$\d+|\d+(?:\.\d+)?)\s*\)?%?))*\s*\)?%?)$/;
      const match = exprRegex.exec(clean);
      if (!match) return { memo: clean, expr: "" };
      const expr = match[1].trim();
      const memo = clean.slice(0, match.index).trim();
      return { memo, expr };
    }

    function replaceLineRefs(expr, resultsByLine) {
      return expr.replace(/\$(\d+)/g, (_, numStr) => {
        const refLine = parseInt(numStr, 10);
        const val = resultsByLine[refLine];
        return typeof val === "number" ? String(val) : "0";
      });
    }

    function classifyCategory(memo) {
      const m = memo.toLowerCase();
      const hasAny = (words) => words.some((w) => m.includes(w.toLowerCase()));
      if (hasAny(["食", "昼", "朝", "夕", "飯", "ごはん", "パン", "ラーメン", "牛丼", "コンビニ", "スーパー", "お菓子", "おやつ", "ジュース", "飲み物", "カフェ", "マック", "弁当", "寿司", "マミー"])) return "食費";
      if (hasAny(["電車", "バス", "交通", "Suica", "PASMO", "切符", "自転車"])) return "交通";
      if (hasAny(["本", "ノート", "ペン", "文房具", "参考書", "学校", "部活", "教材", "塾"])) return "学用品";
      if (hasAny(["ゲーム", "課金", "映画", "マンガ", "漫画", "遊び", "カラオケ", "ガチャ", "Google Play", "プリペイド"])) return "娯楽";
      if (hasAny(["日用品", "薬", "シャンプー", "歯ブラシ", "服", "靴", "雑貨"])) return "日用品";
      return "その他";
    }

    function evaluateMath(input) {
      const s = input.replace(/\s+/g, "");
      if (!s) return null;
      let pos = 0;

      function peek() {
        return pos < s.length ? s[pos] : null;
      }

      function parseFactor() {
        const ch = peek();
        if (ch === null) throw new Error("unexpected end");
        if (ch === "+") {
          pos++;
          return parseFactor();
        }
        if (ch === "-") {
          pos++;
          return -parseFactor();
        }
        if (ch === "(") {
          pos++;
          const v = parseExpression();
          if (peek() === ")") pos++;
          return v;
        }
        const start = pos;
        while (pos < s.length && ((s[pos] >= "0" && s[pos] <= "9") || s[pos] === ".")) {
          pos++;
        }
        if (start === pos) throw new Error("expected number");
        return parseFloat(s.slice(start, pos));
      }

      function parseTermWithPercent() {
        let left = parseFactor();
        let isPct = false;
        if (peek() === "%") {
          pos++;
          isPct = true;
        }
        while (pos < s.length) {
          const op = peek();
          if (op === "*" || op === "/") {
            pos++;
            let right = parseFactor();
            if (peek() === "%") {
              pos++;
              right /= 100.0;
            }
            left = op === "*" ? left * right : right === 0 ? NaN : left / right;
            isPct = false;
          } else {
            break;
          }
        }
        return { value: left, isPercent: isPct };
      }

      function parseExpression() {
        let left = parseTermWithPercent().value;
        while (pos < s.length) {
          const op = peek();
          if (op === "+" || op === "-") {
            pos++;
            const right = parseTermWithPercent();
            const delta = right.isPercent ? left * (right.value / 100.0) : right.value;
            left = op === "+" ? left + delta : left - delta;
          } else {
            break;
          }
        }
        return left;
      }

      try {
        const val = parseExpression();
        return pos === s.length && Number.isFinite(val) ? val : null;
      } catch {
        return null;
      }
    }

    function evaluateDocument(content) {
      const rawLines = String(content || "").split("\n");
      const resultsByLine = {};
      const lines = [];
      let expenseSum = 0;
      let incomeSum = 0;
      const categoryMap = {};

      rawLines.forEach((raw, idx) => {
        const lineNumber = idx + 1;
        const trimmed = raw.trim();
        if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("//")) {
          lines.push({ lineNumber, rawText: raw, memoLabel: trimmed, expression: "", value: null, isIncome: false, category: "" });
          return;
        }
        const norm = normalize(trimmed);
        const { memo, expr } = splitMemoAndExpression(norm);
        const exprWithRefs = replaceLineRefs(expr, resultsByLine);
        const value = exprWithRefs ? evaluateMath(exprWithRefs) : null;

        if (value !== null) {
          resultsByLine[lineNumber] = value;
          const explicitPlus = expr.trim().startsWith("+");
          const isChoreIncome = memo.includes("お手伝い") || memo.includes("おてつだい");
          const isIncomeKeyword = isChoreIncome || ["収入", "お小遣い", "おこづかい", "報酬", "給料", "入金", "ボーナス"].some((k) => memo.includes(k));
          const isIncome = explicitPlus || isIncomeKeyword;
          const absVal = Math.abs(value);
          const category = isChoreIncome ? "お手伝い収入" : isIncome ? "収入" : classifyCategory(memo);

          if (isIncome) {
            incomeSum += absVal;
          } else {
            expenseSum += absVal;
            categoryMap[category] = (categoryMap[category] || 0) + absVal;
          }
          lines.push({ lineNumber, rawText: raw, memoLabel: memo, expression: expr, value, isIncome, category });
        } else {
          lines.push({ lineNumber, rawText: raw, memoLabel: trimmed, expression: "", value: null, isIncome: false, category: "" });
        }
      });

      const totalExpense = Math.round(expenseSum);
      const totalIncome = Math.round(incomeSum);
      const categoryTotals = Object.entries(categoryMap)
        .sort((a, b) => b[1] - a[1])
        .map(([cat, amt]) => ({ category: cat, amount: Math.round(amt) }));

      return {
        lines,
        totalExpense,
        totalIncome,
        netBalance: totalIncome - totalExpense,
        categoryTotals
      };
    }

    return { evaluateDocument };
  })();

  let kakeiboNotes = [];
  let selectedKakeiboNoteId = "";

  function kakeiboStorageKey() {
    return `wakashi_kakeibo_notes_${state.auth.uid || "default"}`;
  }

  function kakeiboSyncPrefKey() {
    return `wakashi_kakeibo_sync_${state.auth.uid || "default"}`;
  }

  function kakeiboSyncedTxKey() {
    return `wakashi_kakeibo_synced_tx_${state.auth.uid || "default"}`;
  }

  function isKakeiboBalanceSyncEnabled() {
    try {
      const v = localStorage.getItem(kakeiboSyncPrefKey());
      return v === null ? true : v === "1";
    } catch {
      return true;
    }
  }

  function setKakeiboBalanceSyncEnabled(enabled) {
    try {
      localStorage.setItem(kakeiboSyncPrefKey(), enabled ? "1" : "0");
    } catch {
      // ignore
    }
  }

  function appendIncomesToKakeibo(txList) {
    if (!txList || txList.length === 0) return;
    let syncedIds = [];
    try {
      syncedIds = JSON.parse(localStorage.getItem(kakeiboSyncedTxKey()) || "[]");
      if (!Array.isArray(syncedIds)) syncedIds = [];
    } catch {
      syncedIds = [];
    }
    const syncedSet = new Set(syncedIds);
    const toAppend = txList.filter((t) => t && t.id && !syncedSet.has(t.id));
    if (toAppend.length === 0) return;

    loadKakeiboNotes();
    const active = getActiveKakeiboNote();
    const newLines = toAppend.map((t) => {
      syncedSet.add(t.id);
      const label = (t.title || "お手伝い").trim();
      return `${label} +${Math.round(t.amount)}`;
    });
    const prefix = active.content && !active.content.endsWith("\n") ? "\n" : "";
    active.content = (active.content || "") + prefix + newLines.join("\n");
    active.updatedAt = Date.now();
    saveKakeiboNotes();
    try {
      localStorage.setItem(kakeiboSyncedTxKey(), JSON.stringify([...syncedSet].slice(-200)));
    } catch {
      // ignore
    }
  }

  function defaultKakeiboTitle() {
    const now = new Date();
    return `${now.getFullYear()}年${now.getMonth() + 1}月 家計簿`;
  }

  function loadKakeiboNotes() {
    try {
      const raw = localStorage.getItem(kakeiboStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          kakeiboNotes = parsed;
          return;
        }
      }
    } catch {
      // ignore
    }
    const first = { id: uid("kb"), title: defaultKakeiboTitle(), content: "", updatedAt: Date.now() };
    kakeiboNotes = [first];
    if (!selectedKakeiboNoteId) selectedKakeiboNoteId = first.id;
    saveKakeiboNotes();
  }

  function saveKakeiboNotes() {
    try {
      localStorage.setItem(kakeiboStorageKey(), JSON.stringify(kakeiboNotes));
    } catch {
      // ignore
    }
  }

  let sharedKbSaveTimer = null;
  let editingShareMode = "private";

  function scheduleSharedKakeiboSave() {
    clearTimeout(sharedKbSaveTimer);
    sharedKbSaveTimer = setTimeout(() => {
      persistHouseToCloud();
    }, 600);
  }

  function isSharedNoteVisibleToMe(note) {
    const myUid = state.auth.uid || state.currentUserId;
    if (!note) return false;
    if (note.ownerUid === myUid) return true;
    if (note.shareMode === "family") return true;
    if (note.shareMode === "custom") {
      const excluded = Array.isArray(note.excludedUids) ? note.excludedUids : [];
      return !excluded.includes(myUid);
    }
    return false;
  }

  function getVisibleKakeiboNotes() {
    loadKakeiboNotes();
    const shared = (Array.isArray(state.sharedKakeiboNotes) ? state.sharedKakeiboNotes : []).filter(
      isSharedNoteVisibleToMe
    );
    const sharedIds = new Set(shared.map((n) => n.id));
    const localOnly = kakeiboNotes.filter((n) => !sharedIds.has(n.id));
    return [...localOnly, ...shared];
  }

  function getNoteShareBadge(note) {
    if (!note || !note.shareMode || note.shareMode === "private") {
      return { text: "🔒 自分だけ", shared: false, short: "" };
    }
    if (note.shareMode === "family") {
      return { text: "👨‍👩‍👧‍👦 家族に共有中", shared: true, short: "👥" };
    }
    return { text: "🎯 限定共有中", shared: true, short: "🎯" };
  }

  function getActiveKakeiboNote() {
    const all = getVisibleKakeiboNotes();
    if (all.length === 0) {
      loadKakeiboNotes();
      return kakeiboNotes[0];
    }
    const found = all.find((n) => n.id === selectedKakeiboNoteId);
    if (found) return found;
    selectedKakeiboNoteId = all[0].id;
    return all[0];
  }

  function isNoteCloudShared(note) {
    return Boolean(note && Array.isArray(state.sharedKakeiboNotes) && state.sharedKakeiboNotes.some((s) => s.id === note.id));
  }

  function openKbShareModal() {
    const active = getActiveKakeiboNote();
    if (!active) return;
    const isShared = isNoteCloudShared(active);
    editingShareMode = isShared ? (active.shareMode || "family") : "private";
    const excluded = new Set(Array.isArray(active.excludedUids) ? active.excludedUids : []);
    const myUid = state.auth.uid || state.currentUserId;

    document.getElementById("kb-share-note-name").textContent = `ノート「${active.title}」の共有範囲を選んでください`;
    document.querySelectorAll("#kb-share-mode-chips .kb-share-mode-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.shareMode === editingShareMode);
    });

    const others = Object.values(state.users).filter((u) => u.id !== myUid);
    const listEl = document.getElementById("kb-share-members-list");
    if (others.length === 0) {
      listEl.innerHTML = `<div class="list-sub">まだ他の家族メンバーが参加していません</div>`;
    } else {
      listEl.innerHTML = others
        .map(
          (u) => `
          <label class="kb-share-member-row">
            <span>${escapeHtml(u.name)}（${escapeHtml(u.role === "parent" ? "親" : (u.roleLabel || "メンバー"))}）</span>
            <input type="checkbox" data-share-uid="${u.id}" ${!excluded.has(u.id) ? "checked" : ""} />
          </label>
        `
        )
        .join("");
    }
    document.getElementById("kb-share-members-wrap").classList.toggle("hidden", editingShareMode !== "custom");
    document.getElementById("modal-kb-share").classList.remove("hidden");
  }

  function renderKakeiboTab() {
    const visibleNotes = getVisibleKakeiboNotes();
    const activeNote = getActiveKakeiboNote();
    const summary = KakeiboEngine.evaluateDocument(activeNote.content || "");

    document.getElementById("kb-active-title").textContent = activeNote.title;
    document.getElementById("kb-btn-delete-note").classList.toggle("hidden", visibleNotes.length <= 1);

    const badge = getNoteShareBadge(activeNote);
    const pillEl = document.getElementById("kb-share-pill");
    if (pillEl) {
      pillEl.textContent = badge.text;
      pillEl.classList.toggle("shared", badge.shared);
    }

    const netEl = document.getElementById("kb-net-balance");
    netEl.textContent = `${summary.netBalance >= 0 ? "+" : "-"}¥${fmt(Math.abs(summary.netBalance))}`;
    netEl.classList.toggle("kb-pos", summary.netBalance >= 0);
    netEl.classList.toggle("kb-neg", summary.netBalance < 0);

    document.getElementById("kb-total-income").textContent = `+¥${fmt(summary.totalIncome)}`;
    document.getElementById("kb-total-expense").textContent = `-¥${fmt(summary.totalExpense)}`;

    const user = currentUser();
    const linkedBalEl = document.getElementById("kb-linked-balance");
    if (linkedBalEl) linkedBalEl.textContent = `¥${fmt(user ? user.balance : 0)}`;
    const syncToggle = document.getElementById("kb-sync-toggle");
    if (syncToggle) syncToggle.checked = isKakeiboBalanceSyncEnabled();

    const editor = document.getElementById("kb-editor");
    if (editor.value !== (activeNote.content || "")) {
      editor.value = activeNote.content || "";
    }

    // ノート切替チップ
    const chipsEl = document.getElementById("kb-note-chips");
    chipsEl.innerHTML = visibleNotes
      .map((n) => {
        const b = getNoteShareBadge(n);
        return `
        <button type="button" class="m3-chip ${n.id === activeNote.id ? "active" : ""}" data-kb-note="${n.id}">
          <span class="ms chip-check">check</span>${b.short ? `${b.short} ` : ""}${escapeHtml(n.title)}
        </button>
      `;
      })
      .join("");
    chipsEl.querySelectorAll("[data-kb-note]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedKakeiboNoteId = btn.dataset.kbNote;
        renderKakeiboTab();
      });
    });

    // リアルタイム行計算結果
    const validLines = summary.lines.filter((l) => l.value !== null);
    document.getElementById("kb-results-title").textContent = `リアルタイム計算結果（${validLines.length}行）`;
    const resList = document.getElementById("kb-results-list");
    if (validLines.length === 0) {
      resList.innerHTML = `<div class="list-sub" style="padding: 12px 0;">メモと金額を入力すると、1行ごとに自動で計算結果が表示されます。</div>`;
    } else {
      resList.innerHTML = validLines
        .map((line) => {
          const v = Math.round(line.value);
          const prefix = line.isIncome ? "+" : "-";
          return `
            <div class="kb-res-row">
              <div class="kb-res-left">
                <span class="kb-line-ref">$${line.lineNumber}</span>
                <div style="min-width:0;">
                  <div class="kb-res-memo">${escapeHtml(line.memoLabel || line.expression)}</div>
                  <div class="kb-res-meta">${escapeHtml(line.category)} ・ ${escapeHtml(line.expression)}</div>
                </div>
              </div>
              <div class="kb-res-val ${line.isIncome ? "kb-pos" : ""}">${prefix}¥${fmt(Math.abs(v))}</div>
            </div>
          `;
        })
        .join("");
    }

    // カテゴリ別支出内訳
    const catCard = document.getElementById("kb-cat-card");
    const catList = document.getElementById("kb-cat-list");
    if (summary.categoryTotals.length > 0 && summary.totalExpense > 0) {
      catCard.classList.remove("hidden");
      catList.innerHTML = summary.categoryTotals
        .map(({ category, amount }) => {
          const pct = Math.min(100, Math.round((amount / summary.totalExpense) * 100));
          return `
            <div class="kb-cat-item">
              <div class="kb-cat-head">
                <span>${escapeHtml(category)}</span>
                <strong>¥${fmt(amount)}（${pct}%）</strong>
              </div>
              <div class="m3-progress-track">
                <div class="m3-progress-bar" style="width:${pct}%; background: var(--md-primary);"></div>
              </div>
            </div>
          `;
        })
        .join("");
    } else {
      catCard.classList.add("hidden");
    }

    // 撮影したレシート写真ギャラリー
    const rcpCard = document.getElementById("kb-receipt-gallery-card");
    const rcpGallery = document.getElementById("kb-receipt-gallery");
    const receipts = Array.isArray(activeNote.receipts) ? activeNote.receipts : [];
    if (receipts.length > 0) {
      rcpCard.classList.remove("hidden");
      rcpGallery.innerHTML = receipts
        .map(
          (r) => `
          <div class="kb-receipt-card">
            <img src="${r.thumb}" class="kb-receipt-thumb" alt="${escapeHtml(r.label || "レシート")}" data-rcp-zoom="${r.id}" />
            <button type="button" class="kb-receipt-del" data-rcp-del="${r.id}" title="写真を削除">
              <span class="ms">close</span>
            </button>
            <div class="kb-receipt-meta">
              <strong>${escapeHtml(r.label || "レシート")}</strong>
              <span>¥${fmt(r.amount || 0)}</span>
            </div>
          </div>
        `
        )
        .join("");
      rcpGallery.querySelectorAll("[data-rcp-zoom]").forEach((img) => {
        img.addEventListener("click", () => {
          const hit = receipts.find((x) => x.id === img.dataset.rcpZoom);
          if (hit) openPhotoModal(hit.thumb);
        });
      });
      rcpGallery.querySelectorAll("[data-rcp-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeNote.receipts = receipts.filter((x) => x.id !== btn.dataset.rcpDel);
          saveKakeiboNotes();
          renderKakeiboTab();
          showSnackbar("レシート写真を削除しました");
        });
      });
    } else {
      rcpCard.classList.add("hidden");
    }
  }

  /* ==================== 家計簿：レシート撮影＆クライアントOCR（Tesseract.js） ==================== */
  let tesseractLoadPromise = null;
  let pendingReceiptThumb = "";
  let pendingReceiptMode = "total";
  let pendingReceiptItems = [];
  let receiptScanToken = 0;

  function loadTesseractJs() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tesseractLoadPromise) return tesseractLoadPromise;
    tesseractLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
      s.async = true;
      s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error("Tesseract unavailable")));
      s.onerror = () => {
        tesseractLoadPromise = null;
        reject(new Error("OCRライブラリの読み込みに失敗しました"));
      };
      document.head.appendChild(s);
    });
    return tesseractLoadPromise;
  }

  function prepareReceiptImages(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("画像の読み込みに失敗しました"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("画像のデコードに失敗しました"));
        img.onload = () => {
          // 1) OCR用：最大幅1400px＋グレースケール＆コントラスト強調
          const ocrScale = Math.min(1, 1400 / Math.max(img.width, img.height));
          const ow = Math.max(1, Math.round(img.width * ocrScale));
          const oh = Math.max(1, Math.round(img.height * ocrScale));
          const ocrCanvas = document.createElement("canvas");
          ocrCanvas.width = ow;
          ocrCanvas.height = oh;
          const octx = ocrCanvas.getContext("2d");
          octx.drawImage(img, 0, 0, ow, oh);
          const imgData = octx.getImageData(0, 0, ow, oh);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const boosted = Math.max(0, Math.min(255, (gray - 128) * 1.45 + 135));
            d[i] = d[i + 1] = d[i + 2] = boosted;
          }
          octx.putImageData(imgData, 0, 0);
          const ocrDataUrl = ocrCanvas.toDataURL("image/jpeg", 0.9);

          // 2) 保存＆プレビュー用：軽量サムネイル（最大幅520px）
          const thumbScale = Math.min(1, 520 / Math.max(img.width, img.height));
          const tw = Math.max(1, Math.round(img.width * thumbScale));
          const th = Math.max(1, Math.round(img.height * thumbScale));
          const thumbCanvas = document.createElement("canvas");
          thumbCanvas.width = tw;
          thumbCanvas.height = th;
          thumbCanvas.getContext("2d").drawImage(img, 0, 0, tw, th);
          const thumbDataUrl = thumbCanvas.toDataURL("image/jpeg", 0.68);

          resolve({ ocrDataUrl, thumbDataUrl });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  const KNOWN_RECEIPT_STORES = [
    { re: /セブン|7-?eleven|seven/i, name: "セブン-イレブン", cat: "食費" },
    { re: /ファミマ|ファミリーマート|family\s?mart/i, name: "ファミリーマート", cat: "食費" },
    { re: /ローソン|lawson/i, name: "ローソン", cat: "食費" },
    { re: /ミニストップ|ministop/i, name: "ミニストップ", cat: "食費" },
    { re: /イオン|aeon/i, name: "イオン", cat: "食費" },
    { re: /マックスバリュ|maxvalu/i, name: "マックスバリュ", cat: "食費" },
    { re: /業務スーパー/i, name: "業務スーパー", cat: "食費" },
    { re: /ライフ|life/i, name: "ライフ", cat: "食費" },
    { re: /ドン・?キホーテ|don\s?quijote/i, name: "ドン・キホーテ", cat: "日用品" },
    { re: /ダイソー|daiso/i, name: "ダイソー", cat: "日用品" },
    { re: /セリア|seria/i, name: "セリア", cat: "日用品" },
    { re: /キャンドゥ|can\s?do/i, name: "キャンドゥ", cat: "日用品" },
    { re: /マツモトキヨシ|マツキヨ/i, name: "マツモトキヨシ", cat: "日用品" },
    { re: /ウエルシア|welcia/i, name: "ウエルシア", cat: "日用品" },
    { re: /スギ薬局/i, name: "スギ薬局", cat: "日用品" },
    { re: /ツルハ/i, name: "ツルハドラッグ", cat: "日用品" },
    { re: /マクドナルド|mcdonald/i, name: "マクドナルド", cat: "食費" },
    { re: /スターバックス|starbucks/i, name: "スターバックス", cat: "食費" },
    { re: /すき家/i, name: "すき家", cat: "食費" },
    { re: /吉野家/i, name: "吉野家", cat: "食費" },
    { re: /松屋/i, name: "松屋", cat: "食費" },
    { re: /サイゼリヤ/i, name: "サイゼリヤ", cat: "食費" },
    { re: /ガスト/i, name: "ガスト", cat: "食費" },
    { re: /無印良品|muji/i, name: "無印良品", cat: "日用品" },
    { re: /ユニクロ|uniqlo/i, name: "ユニクロ", cat: "日用品" },
    { re: /ニトリ|nitori/i, name: "ニトリ", cat: "日用品" },
  ];

  function normalizeReceiptDigits(str) {
    return String(str || "")
      .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
      .replace(/[，,]/g, ",")
      .replace(/[￥¥]/g, "¥");
  }

  function extractPriceFromLine(line) {
    const clean = normalizeReceiptDigits(line);
    // 日付・電話番号・時刻っぽい行は除外
    if (/(?:20\d{2}[\/年-]\d{1,2}|TEL|電話|\d{2,4}-\d{2,4}-\d{3,4}|\d{1,2}:\d{2})/i.test(clean)) {
      return null;
    }
    const matches = [...clean.matchAll(/(?:¥\s*)?(\d{1,3}(?:,\d{3})+|\d{2,6})(?:\s*円)?/g)];
    if (matches.length === 0) return null;
    const last = matches[matches.length - 1];
    const num = parseInt(last[1].replace(/,/g, ""), 10);
    if (!Number.isFinite(num) || num <= 0 || num > 1000000) return null;
    return { amount: num, index: last.index };
  }

  function parseReceiptText(rawText) {
    const text = normalizeReceiptDigits(rawText || "");
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter((l) => l.length > 0);

    // 1) 店名＆カテゴリ推測
    let store = "";
    let cat = "";
    for (const s of KNOWN_RECEIPT_STORES) {
      if (s.re.test(text)) {
        store = s.name;
        cat = s.cat;
        break;
      }
    }
    if (!store) {
      for (const l of lines.slice(0, 5)) {
        if (l.length >= 2 && l.length <= 24 && !/^[\d\s\-/:.¥円]+$/.test(l) && !/領収|レシート|登録番号|TEL/i.test(l)) {
          store = l.replace(/[¥￥].*$/, "").trim();
          break;
        }
      }
    }

    // 2) 合計金額の抽出（合計・お買上 > 小計 > 最大金額）
    let total = null;
    let subtotal = null;
    const ignoreTotalRe = /お預|預り|お釣|釣銭|おつり|ポイント|残高|現金|クレジット|電子マネー|ペイ|番号|内税|外税|消費税|対象額/;
    const strongTotalRe = /(?:合\s*計|お\s*買\s*上|お買上げ|領\s*収|支払計|お支払|TOTAL|計\s*[¥\d])/i;
    const subTotalRe = /小\s*計/i;

    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (ignoreTotalRe.test(l)) continue;
      const p = extractPriceFromLine(l);
      if (strongTotalRe.test(l)) {
        if (p) {
          total = p.amount;
        } else if (i + 1 < lines.length) {
          const nextP = extractPriceFromLine(lines[i + 1]);
          if (nextP) total = nextP.amount;
        }
      } else if (subTotalRe.test(l) && p && subtotal === null) {
        subtotal = p.amount;
      }
    }

    // 3) 明細行の抽出
    const items = [];
    const skipItemRe = /合計|小計|お預|預り|お釣|釣銭|おつり|消費税|内税|外税|税率|対象|ポイント|現金|クレジット|領収|レシート|登録番号|ありがと|来店|担当|レジ|No\.|点$/;
    for (const l of lines) {
      if (skipItemRe.test(l)) continue;
      const p = extractPriceFromLine(l);
      if (!p) continue;
      const name = l
        .slice(0, p.index)
        .replace(/[*※軽◎●・]+$/g, "")
        .replace(/^[0-9０-９\s\-_.]+/, "")
        .trim();
      if (name.length >= 1 && name.length <= 28 && !/^[\d\s¥,円]+$/.test(name)) {
        items.push({ name, amount: p.amount });
      }
    }

    if (total === null) {
      if (subtotal !== null) {
        total = subtotal;
      } else if (items.length > 0) {
        total = items.reduce((acc, it) => acc + it.amount, 0);
      } else {
        // 最後のフォールバック：出現した妥当な金額の最大値
        let maxNum = 0;
        for (const l of lines) {
          if (ignoreTotalRe.test(l)) continue;
          const p = extractPriceFromLine(l);
          if (p && p.amount > maxNum) maxNum = p.amount;
        }
        if (maxNum > 0) total = maxNum;
      }
    }

    return {
      store: store || "レシート",
      cat,
      total: total || 0,
      items: items.slice(0, 20),
    };
  }

  function renderReceiptItemsEditor() {
    const listEl = document.getElementById("rcp-items-list");
    const itemsBtn = document.getElementById("rcp-mode-items-btn");
    itemsBtn.innerHTML = `<span class="ms chip-check">check</span>明細をまとめて追加${pendingReceiptItems.length > 0 ? `（${pendingReceiptItems.length}件）` : ""}`;

    if (pendingReceiptItems.length === 0) {
      listEl.innerHTML = `<div class="list-sub" style="padding: 8px 0;">明細が見つかりませんでした。「行を追加」から手動で追加できます。</div>`;
      return;
    }

    listEl.innerHTML = pendingReceiptItems
      .map(
        (it, idx) => `
        <div class="rcp-item-row">
          <input type="text" class="m3-field rcp-it-name" data-idx="${idx}" value="${escapeHtml(it.name)}" placeholder="品名" maxlength="32" />
          <input type="number" class="m3-field rcp-it-amt" data-idx="${idx}" value="${it.amount || ""}" placeholder="金額" min="1" max="10000000" />
          <button type="button" class="m3-icon-btn" data-rcp-rm="${idx}" title="削除"><span class="ms">close</span></button>
        </div>
      `
      )
      .join("");

    listEl.querySelectorAll(".rcp-it-name").forEach((inp) => {
      inp.addEventListener("input", () => {
        pendingReceiptItems[Number(inp.dataset.idx)].name = inp.value;
      });
    });
    listEl.querySelectorAll(".rcp-it-amt").forEach((inp) => {
      inp.addEventListener("input", () => {
        pendingReceiptItems[Number(inp.dataset.idx)].amount = parseInt(inp.value, 10) || 0;
      });
    });
    listEl.querySelectorAll("[data-rcp-rm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pendingReceiptItems.splice(Number(btn.dataset.rcpRm), 1);
        renderReceiptItemsEditor();
      });
    });
  }

  function setReceiptMode(mode) {
    pendingReceiptMode = mode;
    document.querySelectorAll("#rcp-mode-chips .m3-chip").forEach((c) => {
      c.classList.toggle("active", c.dataset.rcpMode === mode);
    });
    document.getElementById("rcp-total-panel").classList.toggle("hidden", mode !== "total");
    document.getElementById("rcp-items-panel").classList.toggle("hidden", mode !== "items");
  }

  async function handleReceiptFileSelected(file) {
    if (!file) return;
    const token = ++receiptScanToken;

    // 初期状態にリセットしてシートを開く
    pendingReceiptThumb = "";
    pendingReceiptItems = [];
    setReceiptMode("total");
    document.getElementById("rcp-store-input").value = "";
    document.getElementById("rcp-amount-input").value = "";
    document.getElementById("rcp-cat-select").value = "";
    document.getElementById("rcp-raw-wrap").classList.add("hidden");
    document.getElementById("rcp-raw-text").textContent = "";
    document.getElementById("rcp-ocr-status").textContent = "写真を準備しています...";
    document.getElementById("rcp-ocr-bar").style.width = "10%";
    const u = currentUser();
    const deductChk = document.getElementById("rcp-deduct-balance");
    const deductLbl = document.getElementById("rcp-deduct-label");
    if (deductChk) deductChk.checked = isKakeiboBalanceSyncEnabled();
    if (deductLbl) deductLbl.textContent = `家計簿と連携して残高から引く（現在 ¥${fmt(u ? u.balance : 0)}）`;
    renderReceiptItemsEditor();
    document.getElementById("sheet-receipt").classList.remove("hidden");

    try {
      const { ocrDataUrl, thumbDataUrl } = await prepareReceiptImages(file);
      if (token !== receiptScanToken) return;

      pendingReceiptThumb = thumbDataUrl;
      document.getElementById("rcp-preview-img").src = thumbDataUrl;
      document.getElementById("rcp-ocr-status").textContent = "OCRエンジンを読み込んでいます...";
      document.getElementById("rcp-ocr-bar").style.width = "20%";

      const Tesseract = await loadTesseractJs();
      if (token !== receiptScanToken) return;

      const result = await Tesseract.recognize(ocrDataUrl, "jpn+eng", {
        logger: (m) => {
          if (token !== receiptScanToken) return;
          const pct = Math.max(15, Math.min(98, Math.round((m.progress || 0) * 100)));
          document.getElementById("rcp-ocr-bar").style.width = `${pct}%`;
          if (m.status === "loading language traineddata") {
            document.getElementById("rcp-ocr-status").textContent = `日本語辞書を読み込み中... ${pct}%`;
          } else if (m.status === "recognizing text") {
            document.getElementById("rcp-ocr-status").textContent = `レシートの文字を読み取り中... ${pct}%`;
          }
        },
      });
      if (token !== receiptScanToken) return;

      const rawText = (result && result.data && result.data.text) || "";
      const parsed = parseReceiptText(rawText);

      document.getElementById("rcp-ocr-bar").style.width = "100%";
      document.getElementById("rcp-ocr-status").textContent =
        parsed.total > 0
          ? `読み取り完了！ 合計 ¥${fmt(parsed.total)} を検出しました`
          : "読み取り完了（金額が取れなかった場合は下で入力してください）";

      // ユーザーが既に入力していたら上書きしない
      const storeInput = document.getElementById("rcp-store-input");
      const amtInput = document.getElementById("rcp-amount-input");
      const catSelect = document.getElementById("rcp-cat-select");
      if (!storeInput.value.trim()) storeInput.value = parsed.store;
      if (!amtInput.value && parsed.total > 0) amtInput.value = String(parsed.total);
      if (!catSelect.value && parsed.cat) catSelect.value = parsed.cat;

      pendingReceiptItems = parsed.items;
      renderReceiptItemsEditor();

      if (rawText.trim()) {
        document.getElementById("rcp-raw-text").textContent = rawText.trim();
        document.getElementById("rcp-raw-wrap").classList.remove("hidden");
      }
    } catch (err) {
      if (token !== receiptScanToken) return;
      document.getElementById("rcp-ocr-bar").style.width = "100%";
      document.getElementById("rcp-ocr-status").textContent =
        "自動読み取りできませんでした。上の写真を見ながら下で金額を入力してください。";
    }
  }

  function renderHistoryTab() {
    const user = currentUser();
    const isParent = user.role === "parent";
    const appBal = Number(user.balance) || 0;
    const availBal = getAvailableBalance(user.id);
    const reservedBal = getReservedBalance(user.id);
    const realCash = Number(user.realCash) || 0;
    const appEl = document.getElementById("hist-app-balance");
    const realEl = document.getElementById("hist-real-cash");
    const totEl = document.getElementById("hist-total-money");
    const availNoteEl = document.getElementById("hist-avail-note");
    const appBtnLabel = document.getElementById("btn-add-app-money-label");
    const depBtn = document.getElementById("btn-deposit-app-money");
    const subEl = document.getElementById("hist-wallet-sub");
    if (appEl) appEl.textContent = `¥${fmt(appBal)}`;
    if (realEl) realEl.textContent = `¥${fmt(realCash)}`;
    if (totEl) totEl.textContent = `¥${fmt(appBal + realCash)}`;
    if (availNoteEl) {
      availNoteEl.textContent = isParent
        ? "親・管理者アカウント"
        : reservedBal > 0
        ? `いまもらえる ¥${fmt(availBal)}（手続き中 ¥${fmt(reservedBal)}）`
        : `いまもらえる ¥${fmt(availBal)}`;
    }
    if (appBtnLabel) {
      appBtnLabel.textContent = isParent ? "家族のおうち口座（写真で預かる・渡す）" : "親からお金をもらう";
    }
    if (depBtn) {
      depBtn.classList.toggle("hidden", isParent);
    }
    if (subEl) {
      subEl.textContent = isParent
        ? "家族のおうち口座のお金の預かり・受け渡し（証拠写真つき）と、自分の財布の現金を管理できます"
        : "親からお金をもらうときも、親にお金を預けるときも、証拠写真つきでおうち口座と財布の現金を管理できます";
    }

    const ranked = Object.values(state.users).sort((a, b) => b.totalEarned - a.totalEarned);
    const canRemoveOthers = canManageHouse(user);

    const rankEl = document.getElementById("family-rank-list");
    rankEl.innerHTML = ranked
      .map((u) => {
        const isMe = u.id === state.currentUserId;
        const uReal = Number(u.realCash) || 0;
        return `
          <div class="list-row">
            <div class="list-leading ${isMe ? "accent" : ""}">${escapeHtml(u.initial)}</div>
            <div class="list-body">
              <div class="list-title">${escapeHtml(u.name)}${isMe ? "（あなた）" : ""}</div>
              <div class="list-sub">${escapeHtml(u.roleLabel || (u.role === "parent" ? "親" : "子ども"))} ・ 👛 財布 ¥${fmt(uReal)}</div>
            </div>
            <div class="list-trailing">🏧 ${fmt(u.balance)}円</div>
            ${
              !isMe && canRemoveOthers
                ? `<button type="button" class="m3-icon-btn member-del-btn" data-delete-member="${u.id}" title="${escapeHtml(u.name)}を削除"><span class="ms">delete</span></button>`
                : ""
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
      const ownerOk = isParent ? true : tx.userId === user.id;
      if (!ownerOk) return false;
      const isRealTx = String(tx.sub || "").includes("リアル") || String(tx.sub || "").includes("財布");
      if (activeHistoryFilter === "real") return isRealTx;
      if (activeHistoryFilter === "account") return !isRealTx;
      if (activeHistoryFilter === "in" || activeHistoryFilter === "out") return tx.type === activeHistoryFilter;
      return true;
    });

    const txEl = document.getElementById("tx-list");
    txEl.innerHTML =
      list.length === 0
        ? `<div class="list-row"><div class="list-sub">取引履歴がありません</div></div>`
        : list.slice(0, 40).map((tx) => renderTxRow(tx, isParent)).join("");
    bindPhotoZoom(txEl);
  }

  function compressPhotoFile(file, onDone) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 360 / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        onDone(canvas.toDataURL("image/jpeg", 0.65));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function handlePhotoFile(file) {
    compressPhotoFile(file, (dataUrl) => {
      pendingPhotoDataUrl = dataUrl;
      document.getElementById("apply-photo-preview").src = pendingPhotoDataUrl;
      document.getElementById("apply-photo-preview-wrap").classList.remove("hidden");
    });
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

  async function tryFetchGoogleBirthday(accessToken) {
    if (!accessToken) return null;
    try {
      const res = await fetch("https://people.googleapis.com/v1/people/me?personFields=birthdays", {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!res.ok) return null;
      const data = await res.json();
      const bday = (data.birthdays || []).find((b) => b.date && b.date.year && b.date.month && b.date.day);
      if (!bday) return null;
      const y = String(bday.date.year).padStart(4, "0");
      const m = String(bday.date.month).padStart(2, "0");
      const d = String(bday.date.day).padStart(2, "0");
      const birthday = `${y}-${m}-${d}`;
      const age = calculateAgeFromBirthday(birthday);
      return age !== null ? { birthday, age } : null;
    } catch {
      return null;
    }
  }

  function generateInviteCode() {
    return `WK-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  function buildMemberObject(nickname, birthday, age, studentType, occupation) {
    const isParent = studentType === "parent";
    const occLabel = occupation || STUDENT_LABELS[studentType] || (isParent ? "大人" : "学生");
    return {
      id: state.auth.uid,
      name: nickname,
      initial: nickname.slice(0, 1),
      role: isParent ? "parent" : "child",
      roleLabel: `${occLabel}${age !== null ? `・${age}歳` : ""}`,
      occupation: occLabel,
      photoURL: state.auth.photoURL || "",
      birthday: birthday || "",
      age,
      studentType,
      balance: 0,
      savings: 0,
      totalEarned: 0
    };
  }

  function initFirebase() {
    const cfg = window.WAKASHI_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || !window.firebase) return;
    try {
      if (!window.firebase.apps.length) {
        window.firebase.initializeApp(cfg);
      }
      firebaseAuth = window.firebase.auth();
      db = window.firebase.firestore();
      firebaseAuth.onAuthStateChanged((fbUser) => {
        if (fbUser) {
          loadSignedInUserFromCloud(fbUser);
        } else {
          stopHouseListener();
          state = createEmptyState();
          renderAll();
        }
      });
    } catch (err) {
      console.error("Firebase init error:", err);
    }
  }

  async function startGoogleLogin() {
    if (!firebaseAuth) {
      showSnackbar("Firebase が初期化されていません");
      return;
    }
    let result = null;
    try {
      const provider = new window.firebase.auth.GoogleAuthProvider();
      provider.addScope("https://www.googleapis.com/auth/user.birthday.read");
      result = await firebaseAuth.signInWithPopup(provider);
    } catch {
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
      const bdayInfo = await tryFetchGoogleBirthday(token);
      if (bdayInfo) {
        state.auth.birthday = bdayInfo.birthday;
        state.auth.age = bdayInfo.age;
        state.auth.studentType = guessStudentTypeFromAge(bdayInfo.age);
        selectedStudentType = state.auth.studentType;
      }
      onboardingStep = "1";
      await loadSignedInUserFromCloud(result.user);
      showSnackbar("Googleアカウントでログインしました");
    }
  }

  async function logoutUser() {
    stopHouseListener();
    if (firebaseAuth) {
      try {
        await firebaseAuth.signOut();
      } catch {
        // ignore
      }
    }
    state = createEmptyState();
    document.getElementById("modal-accounts").classList.add("hidden");
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
    showSnackbar("ログアウトしました");
  }

  function openDeleteAccountModal() {
    document.getElementById("modal-accounts").classList.add("hidden");
    document.getElementById("modal-settings").classList.add("hidden");
    document.getElementById("modal-delete-account").classList.remove("hidden");
  }

  async function deleteOwnAccount() {
    const myUid = state.auth.uid;
    const houseCode = state.family.inviteCode;
    stopHouseListener();

    // 1. Firestore の家ドキュメントとユーザープロファイルを完全削除
    if (db && myUid) {
      try {
        if (houseCode) {
          const houseRef = db.collection("houses").doc(houseCode);
          const snap = await houseRef.get();
          if (snap.exists) {
            const data = snap.data();
            const remainingUids = (data.memberUids || []).filter((id) => id !== myUid);
            if (remainingUids.length === 0) {
              await houseRef.delete();
            } else {
              const members = { ...(data.members || {}) };
              delete members[myUid];
              await houseRef.update({
                memberUids: remainingUids,
                members,
                requests: (data.requests || []).filter((r) => r.fromId !== myUid),
                cashouts: (data.cashouts || []).filter((c) => c.fromId !== myUid),
                transactions: (data.transactions || []).filter((t) => t.userId !== myUid),
                updatedAt: Date.now()
              });
            }
          }
        }
        await db.collection("users").doc(myUid).delete();
      } catch (err) {
        console.error("Cloud delete error:", err);
      }
    }

    // 2. Firebase Authentication アカウントを削除
    if (firebaseAuth && firebaseAuth.currentUser) {
      try {
        await firebaseAuth.currentUser.delete();
      } catch (err) {
        if (err && err.code === "auth/requires-recent-login") {
          try {
            const provider = new window.firebase.auth.GoogleAuthProvider();
            await firebaseAuth.currentUser.reauthenticateWithPopup(provider);
            await firebaseAuth.currentUser.delete();
          } catch {
            showSnackbar("アカウント削除には再ログインが必要です。キャンセルされました");
            return;
          }
        } else {
          try {
            await firebaseAuth.signOut();
          } catch {
            // ignore
          }
        }
      }
    }

    try {
      localStorage.removeItem(kakeiboStorageKey());
    } catch {
      // ignore
    }
    state = createEmptyState();
    document.getElementById("modal-delete-account").classList.add("hidden");
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
    showSnackbar("クラウド上のアカウントとデータをすべて削除しました");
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
    document.querySelectorAll("[data-google-login]").forEach((btn) => {
      btn.addEventListener("click", startGoogleLogin);
    });

    // オンボーディング：学生／大人 切替＆プルダウン＆その他入力
    document.querySelectorAll("#onb-group-chips .m3-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        onbGroup = chip.dataset.group;
        document.querySelectorAll("#onb-group-chips .m3-chip").forEach((c) => {
          c.classList.toggle("active", c.dataset.group === onbGroup);
        });
        populateProfileSelect(
          onbGroup,
          document.getElementById("onb-detail-select"),
          document.getElementById("onb-detail-label"),
          document.getElementById("onb-other-wrap"),
          document.getElementById("onb-other-input"),
          ""
        );
      });
    });

    document.getElementById("onb-detail-select").addEventListener("change", (e) => {
      document.getElementById("onb-other-wrap").classList.toggle("hidden", e.target.value !== "__other__");
    });

    // Step 1 → Step 2（生年月日から年齢を自動計算）
    document.getElementById("onb-form-step1").addEventListener("submit", (e) => {
      e.preventDefault();
      const nickname = document.getElementById("onb-nickname").value.trim();
      const birthday = document.getElementById("onb-birthday").value;
      if (!nickname) return showSnackbar("表示名を入力してください");
      const age = calculateAgeFromBirthday(birthday);
      if (age === null) return showSnackbar("正しい生年月日を入力してください");

      state.auth.displayName = nickname;
      state.auth.birthday = birthday;
      state.auth.age = age;
      const guessed = guessProfileFromAge(age);
      onbGroup = guessed.group;
      selectedStudentType = guessed.studentType;
      state.auth.studentType = guessed.studentType;
      state.auth.occupation = guessed.occupation;
      onboardingStep = "2";
      renderOnboarding();
    });

    // Step 2 戻る / 次へ → Step 3（家を作る・家に入る選択）
    document.getElementById("btn-onb-back-1").addEventListener("click", () => setOnboardingStep("1"));
    document.getElementById("btn-onb-next-3").addEventListener("click", () => {
      const sel = document.getElementById("onb-detail-select");
      const oth = document.getElementById("onb-other-input");
      if (sel.value === "__other__" && !oth.value.trim()) {
        showSnackbar("その他の内容を入力してください");
        return;
      }
      const resolved = resolveProfileChoice(onbGroup, sel, oth);
      selectedStudentType = resolved.studentType;
      state.auth.studentType = resolved.studentType;
      state.auth.occupation = resolved.occupation;
      setOnboardingStep("3");
    });

    // Step 3 分岐（家を作る画面 / 家に入る画面）
    document.getElementById("btn-choose-create").addEventListener("click", () => setOnboardingStep("create"));
    document.getElementById("btn-choose-join").addEventListener("click", () => setOnboardingStep("join"));
    document.getElementById("btn-onb-back-2").addEventListener("click", () => setOnboardingStep("2"));
    document.getElementById("btn-back-from-create").addEventListener("click", () => setOnboardingStep("3"));
    document.getElementById("btn-back-from-join").addEventListener("click", () => setOnboardingStep("3"));

    // 家を作る（クラウドに真っさらな家を作成：本人1人・0円スタート）
    document.getElementById("create-house-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nickname = state.auth.displayName || document.getElementById("onb-nickname").value.trim() || "ユーザー";
      const birthday = state.auth.birthday || document.getElementById("onb-birthday").value;
      const age = calculateAgeFromBirthday(birthday) ?? state.auth.age;
      const houseName = document.getElementById("create-house-name").value.trim();
      if (age === null) return showSnackbar("生年月日を入力してください");
      if (!houseName) return showSnackbar("家の名前を入力してください");
      if (!db || !state.auth.uid) return showSnackbar("クラウド接続を確認してください");

      const code = generateInviteCode();
      state.auth.displayName = nickname;
      state.auth.birthday = birthday;
      state.auth.age = age;
      state.auth.studentType = selectedStudentType;
      const member = buildMemberObject(nickname, birthday, age, selectedStudentType, state.auth.occupation);

      try {
        await db.collection("houses").doc(code).set({
          code,
          name: houseName,
          ownerUid: state.auth.uid,
          memberUids: [state.auth.uid],
          members: { [state.auth.uid]: member },
          quests: [],
          requests: [],
          cashouts: [],
          transactions: [],
          updatedAt: Date.now()
        });
        await saveUserProfileDoc(code);
        subscribeToHouse(code);
        window.scrollTo({ top: 0 });
        showSnackbar(`「${houseName}」を作成しました！招待コード：${code}`);
      } catch (err) {
        console.error("Create house error:", err);
        showSnackbar("家の作成に失敗しました（通信または権限を確認してください）");
      }
    });

    // 家に入る（招待コードでクラウドの家に合流）
    document.getElementById("join-house-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nickname = state.auth.displayName || document.getElementById("onb-nickname").value.trim() || "ユーザー";
      const birthday = state.auth.birthday || document.getElementById("onb-birthday").value;
      const age = calculateAgeFromBirthday(birthday) ?? state.auth.age;
      const code = document.getElementById("join-house-code").value.trim().toUpperCase();
      if (age === null) return showSnackbar("生年月日を入力してください");
      if (!code) return showSnackbar("招待コードを入力してください");
      if (!db || !state.auth.uid) return showSnackbar("クラウド接続を確認してください");

      try {
        const houseRef = db.collection("houses").doc(code);
        const snap = await houseRef.get();
        if (!snap.exists) {
          showSnackbar(`招待コード「${code}」の家が見つかりません`);
          return;
        }
        const data = snap.data();
        state.auth.displayName = nickname;
        state.auth.birthday = birthday;
        state.auth.age = age;
        state.auth.studentType = selectedStudentType;

        const occLabel = state.auth.occupation || STUDENT_LABELS[selectedStudentType] || "";
        const existingMember = (data.members || {})[state.auth.uid];
        const member = existingMember
          ? {
              ...existingMember,
              name: nickname,
              initial: nickname.slice(0, 1),
              role: selectedStudentType === "parent" ? "parent" : "child",
              roleLabel: `${occLabel}・${age}歳`,
              occupation: occLabel,
              birthday,
              age,
              studentType: selectedStudentType
            }
          : buildMemberObject(nickname, birthday, age, selectedStudentType, occLabel);

        const nextMemberUids = Array.from(new Set([...(data.memberUids || []), state.auth.uid]));
        await houseRef.update({
          memberUids: nextMemberUids,
          [`members.${state.auth.uid}`]: member,
          updatedAt: Date.now()
        });
        await saveUserProfileDoc(code);
        subscribeToHouse(code);
        window.scrollTo({ top: 0 });
        showSnackbar(`「${data.name || code}」に入りました！`);
      } catch (err) {
        console.error("Join house error:", err);
        showSnackbar("家への参加に失敗しました（招待コードを確認してください）");
      }
    });

    document.getElementById("btn-onb-logout").addEventListener("click", logoutUser);
    document.getElementById("btn-back-to-onboarding").addEventListener("click", () => {
      onboardingStep = "1";
      state.onboardingCompleted = false;
      document.getElementById("modal-accounts").classList.add("hidden");
      renderAll();
      window.scrollTo({ top: 0 });
    });
    document.getElementById("btn-copy-code").addEventListener("click", () => {
      const code = state.family.inviteCode || "";
      if (navigator.clipboard && code) navigator.clipboard.writeText(code).catch(() => {});
      showSnackbar(`招待コード ${code} をコピーしました`);
    });

    document.getElementById("btn-logout").addEventListener("click", logoutUser);
    document.getElementById("btn-open-delete-account").addEventListener("click", openDeleteAccountModal);
    document.getElementById("btn-settings-delete-account").addEventListener("click", openDeleteAccountModal);
    document.getElementById("btn-confirm-delete-account").addEventListener("click", deleteOwnAccount);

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

    document.getElementById("btn-notify").addEventListener("click", async () => {
      if (typeof Notification === "undefined") {
        showSnackbar("このブラウザは通知に対応していません");
        return;
      }
      if (Notification.permission === "denied") {
        showSnackbar("ブラウザの設定で通知がブロックされています");
        return;
      }
      if (Notification.permission !== "granted") {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          showSnackbar("通知が許可されませんでした");
          return;
        }
        state.notifyEnabled = true;
      } else {
        state.notifyEnabled = !state.notifyEnabled;
      }
      localStorage.setItem(NOTIFY_STORAGE_KEY, String(state.notifyEnabled));
      renderChrome();
      if (state.notifyEnabled) {
        sendBrowserNotification("わかし", "リアルタイム通知がONになりました！");
        showSnackbar("通知を ON にしました");
      } else {
        showSnackbar("通知を OFF にしました");
      }
    });

    document.getElementById("btn-test-notify").addEventListener("click", async () => {
      if (typeof Notification === "undefined") {
        showSnackbar("このブラウザは通知に対応していません");
        return;
      }
      if (Notification.permission !== "granted") {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          showSnackbar("通知を許可してください");
          return;
        }
      }
      state.notifyEnabled = true;
      localStorage.setItem(NOTIFY_STORAGE_KEY, "true");
      renderChrome();
      sendBrowserNotification("わかし（テスト通知）", "お手伝い申請や「置きました」が届くとこのように通知されます！");
      showSnackbar("テスト通知を送信しました");
    });

    document.getElementById("btn-sound").addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      localStorage.setItem(SOUND_STORAGE_KEY, String(state.soundEnabled));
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

    document.getElementById("apply-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const user = currentUser();
      const title = document.getElementById("apply-title").value.trim();
      const amount = Math.max(10, Math.round(Number(document.getElementById("apply-amount").value)));
      const note = document.getElementById("apply-note").value.trim();
      if (!title) return;

      if (activeApplyCat === "reverse" && getAvailableBalance(user.id) < amount) {
        showSnackbar(`いま使えるおうち口座残高（${fmt(getAvailableBalance(user.id))}円）を超えています`);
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
        questId: pendingQuestId || null,
        status: "pending",
        negotiation: null,
        createdAt: Date.now()
      });

      // 募集リクエストから申請した場合は、募集リストから自動で消す
      if (pendingQuestId) {
        state.quests = state.quests.filter((item) => item.id !== pendingQuestId);
        pendingQuestId = null;
      }

      document.getElementById("apply-form").reset();
      setApplyAmount(100);
      pendingPhotoDataUrl = null;
      document.getElementById("apply-photo-preview-wrap").classList.add("hidden");
      document.getElementById("sheet-apply").classList.add("hidden");
      await persistHouseToCloud();
      switchTab("tab-review");
      sendBrowserNotification("わかし：お手伝いを申請しました", `「${title}（${fmt(amount)}円）」を申請しました！承認を待っています`);
      showSnackbar("申請をクラウドへ送信しました！");
    });

    document.getElementById("quest-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const cat = document.getElementById("quest-cat").value;
      const title = document.getElementById("quest-title").value.trim();
      const detail = (document.getElementById("quest-detail").value || "").trim();
      const reward = Math.max(10, Math.round(Number(document.getElementById("quest-reward").value)));
      if (!title) return;
      state.quests.unshift({ id: uid("q"), cat, title, detail, reward });
      document.getElementById("quest-form").reset();
      document.getElementById("quest-reward").value = "100";
      document.getElementById("sheet-apply").classList.add("hidden");
      await persistHouseToCloud();
      switchTab("tab-home");
      sendBrowserNotification("わかし：お手伝いを申請しました", `「${title}（+${fmt(reward)}円）」を家族へ申請しました`);
      showSnackbar("お手伝いを申請しました");
    });

    document.getElementById("bonus-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const child = state.users[document.getElementById("bonus-target").value];
      const amount = Math.max(10, Math.round(Number(document.getElementById("bonus-amount").value)));
      const memo = document.getElementById("bonus-memo").value.trim();
      if (!child) return showSnackbar("贈る相手の家族がいません");

      child.balance += amount;
      child.totalEarned += amount;
      addTransaction(child.id, "in", "card_giftcard", "サプライズボーナス", memo, amount);
      document.getElementById("bonus-form").reset();
      document.getElementById("bonus-amount").value = "100";
      document.getElementById("sheet-apply").classList.add("hidden");
      await persistHouseToCloud();
      playCoinSound();
      renderAll();
      showSnackbar(`${child.name}に ${fmt(amount)}円 贈りました`);
    });

    document.getElementById("negotiate-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const req = state.requests.find((r) => r.id === document.getElementById("neg-req-id").value);
      const amount = Math.max(10, Math.round(Number(document.getElementById("neg-amount").value)));
      const comment = document.getElementById("neg-comment").value.trim();
      if (!req) return;

      if (negotiateMode === "parent") {
        req.status = "negotiating";
        req.negotiation = { by: currentUser().id, proposedAmount: amount, comment };
        showSnackbar("交渉メッセージを送信しました");
      } else {
        req.status = "pending";
        req.amount = amount;
        req.note = `【再アピール】${comment}`;
        req.negotiation = null;
        showSnackbar("再アピールを送信しました");
      }
      document.getElementById("modal-negotiate").classList.add("hidden");
      await persistHouseToCloud();
      renderAll();
    });

    // 置きました／取りました証拠写真アップロード＆送信
    document.getElementById("cash-proof-photo").addEventListener("change", (e) => {
      compressPhotoFile(e.target.files[0], (dataUrl) => {
        pendingCashProofPhoto = dataUrl;
        document.getElementById("cash-proof-preview").src = pendingCashProofPhoto;
        document.getElementById("cash-proof-preview-wrap").classList.remove("hidden");
      });
    });
    document.getElementById("btn-remove-cash-proof").addEventListener("click", () => {
      pendingCashProofPhoto = null;
      document.getElementById("cash-proof-photo").value = "";
      document.getElementById("cash-proof-preview-wrap").classList.add("hidden");
    });

    document.getElementById("cash-proof-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const coId = document.getElementById("cash-proof-id").value;
      const action = document.getElementById("cash-proof-action").value;
      const note = document.getElementById("cash-proof-note").value.trim();
      const co = state.cashouts.find((c) => c.id === coId);
      if (!co) return;

      if (!pendingCashProofPhoto) {
        showSnackbar("証拠写真を撮るか選んでください");
        return;
      }

      if (action === "placed") {
        co.status = "placed";
        co.placedPhoto = pendingCashProofPhoto;
        co.placedNote = note || "現金を置きました";
        co.placedAt = Date.now();
        document.getElementById("sheet-cash-proof").classList.add("hidden");
        pendingCashProofPhoto = null;
        await persistHouseToCloud();
        playCoinSound();
        renderAll();
        showSnackbar("「置きました」の証拠写真を送りました！");
      } else if (action === "deposit_taken") {
        const child = state.users[co.fromId];
        if (!child) return;
        child.balance = (Number(child.balance) || 0) + co.amount;
        co.status = "completed";
        co.takenPhoto = pendingCashProofPhoto;
        co.takenNote = note || "親が現金を受け取りました";
        co.takenAt = Date.now();

        if (co.depositSource === "wallet") {
          child.realCash = Math.max(0, (Number(child.realCash) || 0) - co.amount);
          addTransaction(
            child.id,
            "out",
            "account_balance_wallet",
            "親にお金を預けました",
            `👛 財布の現金 → おうち口座へ`,
            co.amount,
            { cashoutId: co.id, isTransfer: true }
          );
          addTransaction(
            child.id,
            "in",
            "savings",
            "親にお金を預けました",
            `🏧 おうち口座へ入金（${co.takenNote}）`,
            co.amount,
            { cashoutId: co.id, isTransfer: true }
          );
        } else {
          addTransaction(
            child.id,
            "in",
            "savings",
            co.memo ? `親に預け入れ：${co.memo}` : "親にお金を預けました",
            `🏧 おうち口座へ入金（${co.takenNote}）`,
            co.amount,
            { cashoutId: co.id }
          );
        }

        document.getElementById("sheet-cash-proof").classList.add("hidden");
        pendingCashProofPhoto = null;
        await persistHouseToCloud();
        playCoinSound();
        renderAll();
        showSnackbar(`預かり完了！${child.name}のおうち口座に +${fmt(co.amount)}円 が入金されました！`);
      } else {
        const child = state.users[co.fromId];
        if (!child || child.balance < co.amount) {
          showSnackbar("残高が不足しています");
          return;
        }
        child.balance -= co.amount;
        child.realCash = (Number(child.realCash) || 0) + co.amount;
        co.status = "completed";
        co.takenPhoto = pendingCashProofPhoto;
        co.takenNote = note || "現金を受け取りました";
        co.takenAt = Date.now();
        addTransaction(
          child.id,
          "out",
          "local_atm",
          "親からお金をもらいました",
          `🏧 おうち口座 → 財布へ（${co.takenNote}）`,
          co.amount,
          { cashoutId: co.id, isTransfer: true }
        );
        addTransaction(
          child.id,
          "in",
          "account_balance_wallet",
          "親からもらった現金",
          "👛 財布の現金（受取完了）",
          co.amount,
          { cashoutId: co.id, isTransfer: true }
        );
        document.getElementById("sheet-cash-proof").classList.add("hidden");
        pendingCashProofPhoto = null;
        await persistHouseToCloud();
        playCoinSound();
        renderAll();
        showSnackbar(`受け取り完了！${fmt(co.amount)}円がおうち口座から「👛 財布の現金」に移動しました！`);
      }
    });

    // 親からお金をもらう／親にお金を預ける モード切替・写真撮影
    document.querySelectorAll("#cashout-mode-tabs [data-cashout-mode]").forEach((chip) => {
      chip.addEventListener("click", () => {
        cashoutMode = chip.dataset.cashoutMode === "deposit" ? "deposit" : "withdraw";
        syncCashoutSheetUi();
      });
    });

    document.querySelectorAll("#deposit-source-chips [data-deposit-src]").forEach((chip) => {
      chip.addEventListener("click", () => {
        depositSource = chip.dataset.depositSrc === "hand" ? "hand" : "wallet";
        syncCashoutSheetUi();
      });
    });

    document.getElementById("deposit-photo").addEventListener("change", (e) => {
      compressPhotoFile(e.target.files[0], (dataUrl) => {
        pendingDepositPhoto = dataUrl;
        document.getElementById("deposit-photo-preview").src = pendingDepositPhoto;
        document.getElementById("deposit-photo-preview-wrap").classList.remove("hidden");
      });
    });
    document.getElementById("btn-remove-deposit-photo").addEventListener("click", () => {
      pendingDepositPhoto = null;
      document.getElementById("deposit-photo").value = "";
      document.getElementById("deposit-photo-preview-wrap").classList.add("hidden");
    });

    document.querySelectorAll("#cashout-presets [data-cashout-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const u = currentUser();
        const raw = btn.dataset.cashoutPreset;
        if (cashoutMode === "deposit") {
          const availReal = getAvailableRealCash(u.id);
          if (raw === "all") {
            document.getElementById("cashout-amount").value = String(Math.max(10, availReal));
          } else {
            const target = Number(raw) || 100;
            const capped = depositSource === "wallet" && availReal >= 10 ? Math.min(availReal, target) : target;
            document.getElementById("cashout-amount").value = String(Math.max(10, capped));
          }
        } else {
          const avail = getAvailableBalance(u.id);
          const val = raw === "all" ? avail : Math.min(avail, Number(raw) || 100);
          document.getElementById("cashout-amount").value = String(Math.max(10, val));
        }
      });
    });

    document.getElementById("cashout-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const u = currentUser();
      const amount = Math.max(10, Math.round(Number(document.getElementById("cashout-amount").value)));
      const memo = document.getElementById("cashout-memo").value.trim();

      if (cashoutMode === "deposit") {
        if (!pendingDepositPhoto) {
          showSnackbar("預ける現金の写真を撮ってください📷");
          return;
        }
        if (depositSource === "wallet") {
          const availReal = getAvailableRealCash(u.id);
          if (availReal < amount) {
            showSnackbar(
              `財布の現金（預け可能 ¥${fmt(availReal)}）を超えています。お年玉など未記録の現金は「手元の現金を預ける」を選んでください`
            );
            return;
          }
        }
        state.cashouts.unshift({
          id: uid("co"),
          kind: "deposit",
          depositSource,
          fromId: u.id,
          method: "現金預け入れ",
          amount,
          memo,
          status: "pending",
          placedPhoto: pendingDepositPhoto,
          placedNote: memo || "預ける現金を置きました",
          placedAt: Date.now(),
          createdAt: Date.now()
        });
        pendingDepositPhoto = null;
        document.getElementById("deposit-photo").value = "";
        document.getElementById("deposit-photo-preview-wrap").classList.add("hidden");
        document.getElementById("cashout-memo").value = "";
        document.getElementById("sheet-cashout").classList.add("hidden");
        await persistHouseToCloud();
        playCoinSound();
        switchTab("tab-review");
        sendBrowserNotification("わかし：親にお金を預ける申請を送りました", `写真つきで ${fmt(amount)}円 の預け入れを申請しました`);
        showSnackbar(`写真つきで親に ${fmt(amount)}円 を預ける申請を送りました！`);
        return;
      }

      const avail = getAvailableBalance(u.id);
      if (avail < amount) {
        showSnackbar(`いまもらえる金額（${fmt(avail)}円）を超えています`);
        return;
      }

      state.cashouts.unshift({
        id: uid("co"),
        kind: "withdraw",
        fromId: u.id,
        method: "現金",
        amount,
        memo,
        status: "pending",
        createdAt: Date.now()
      });
      document.getElementById("cashout-memo").value = "";
      document.getElementById("sheet-cashout").classList.add("hidden");
      await persistHouseToCloud();
      switchTab("tab-review");
      sendBrowserNotification("わかし：お金をもらう申請を送りました", `${fmt(amount)}円を親からもらう申請を送りました`);
      showSnackbar(`親に ${fmt(amount)}円 をもらう申請を送りました！`);
    });

    // 家の計画表（計画の新規作成・編集保存）
    document.getElementById("btn-open-new-plan").addEventListener("click", () => openPlanSheet(""));
    document.getElementById("plan-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const editId = document.getElementById("plan-edit-id").value;
      const cat = document.getElementById("plan-cat").value;
      const title = document.getElementById("plan-title").value.trim();
      const startDate = document.getElementById("plan-start").value;
      const endDate = document.getElementById("plan-end").value;
      const budget = Math.max(0, Math.round(Number(document.getElementById("plan-budget").value) || 0));
      if (!title) return;

      const existing = editId ? state.plans.find((p) => p.id === editId) : null;
      if (existing) {
        existing.cat = cat;
        existing.title = title;
        existing.startDate = startDate;
        existing.endDate = endDate;
        existing.budget = budget;
      } else {
        state.plans.push({
          id: uid("plan"),
          kind: "plan",
          cat,
          title,
          startDate,
          endDate,
          budget,
          cards: [],
          createdBy: currentUser().id,
          createdAt: Date.now()
        });
      }

      document.getElementById("sheet-plan").classList.add("hidden");
      await persistHouseToCloud();
      const targetPlan = existing || state.plans[state.plans.length - 1];
      if (targetPlan) {
        await syncPlanToKakeibo(targetPlan, false);
      }
      renderPlanTab();
      showSnackbar(existing ? `計画「${title}」を更新しました` : `計画「${title}」を作成し、家族共有の家計簿ノートも用意しました！`);
    });

    // 家の計画表（計画内のスケジュールカード追加・編集保存）
    document.getElementById("plan-card-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const planId = document.getElementById("pc-plan-id").value;
      const cardId = document.getElementById("pc-card-id").value;
      const title = document.getElementById("pc-title").value.trim();
      const time = document.getElementById("pc-time").value.trim();
      const cost = Math.max(0, Math.round(Number(document.getElementById("pc-cost").value) || 0));
      const place = document.getElementById("pc-place").value.trim();
      const memo = document.getElementById("pc-memo").value.trim();
      if (!title) return;

      const plan = state.plans.find((p) => p.id === planId);
      if (!plan) return;
      if (!Array.isArray(plan.cards)) plan.cards = [];

      const existing = cardId ? plan.cards.find((c) => c.id === cardId) : null;
      if (existing) {
        existing.title = title;
        existing.time = time;
        existing.cost = cost;
        existing.place = place;
        existing.memo = memo;
      } else {
        plan.cards.push({
          id: uid("pc"),
          title,
          time,
          cost,
          place,
          memo
        });
      }

      document.getElementById("sheet-plan-card").classList.add("hidden");
      await persistHouseToCloud();
      const syncKb = document.getElementById("pc-sync-kb");
      if (syncKb && syncKb.checked) {
        await syncPlanToKakeibo(plan, false);
      }
      renderPlanTab();
      showSnackbar(existing ? "カードを更新して家計簿にも反映しました" : "計画にカードを追加して家計簿にも反映しました！");
    });

    // 家計簿イベント（リアルタイム計算・電卓キー・ノート追加/削除・家族共有）
    document.getElementById("kb-editor").addEventListener("input", (e) => {
      const active = getActiveKakeiboNote();
      active.content = e.target.value;
      active.updatedAt = Date.now();
      if (isNoteCloudShared(active)) {
        scheduleSharedKakeiboSave();
      } else {
        saveKakeiboNotes();
      }
      renderKakeiboTab();
    });

    document.querySelectorAll("#kb-calc-keys .kb-key").forEach((btn) => {
      btn.addEventListener("click", () => {
        const editor = document.getElementById("kb-editor");
        const token = btn.dataset.token || "";
        const start = editor.selectionStart ?? editor.value.length;
        const end = editor.selectionEnd ?? editor.value.length;
        const nextVal = editor.value.slice(0, start) + token + editor.value.slice(end);
        editor.value = nextVal;
        const active = getActiveKakeiboNote();
        active.content = nextVal;
        active.updatedAt = Date.now();
        if (isNoteCloudShared(active)) {
          scheduleSharedKakeiboSave();
        } else {
          saveKakeiboNotes();
        }
        renderKakeiboTab();
        editor.focus();
        editor.setSelectionRange(start + token.length, start + token.length);
      });
    });

    // 家計簿：共有設定モーダル
    document.getElementById("kb-btn-share-note").addEventListener("click", openKbShareModal);
    document.querySelectorAll("#kb-share-mode-chips .kb-share-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        editingShareMode = btn.dataset.shareMode;
        document.querySelectorAll("#kb-share-mode-chips .kb-share-mode-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.shareMode === editingShareMode);
        });
        document.getElementById("kb-share-members-wrap").classList.toggle("hidden", editingShareMode !== "custom");
      });
    });
    document.getElementById("btn-save-kb-share").addEventListener("click", async () => {
      const active = getActiveKakeiboNote();
      if (!active) return;
      const myUid = state.auth.uid || state.currentUserId;
      if (!Array.isArray(state.sharedKakeiboNotes)) state.sharedKakeiboNotes = [];

      if (editingShareMode === "private") {
        // 計画ノートの場合は計画側にも「自分だけ（非公開）」を記録して再共有を防ぐ
        if (String(active.id).startsWith("kb_plan_")) {
          const pid = String(active.id).slice("kb_plan_".length);
          const linkedPlan = state.plans.find((p) => p.id === pid);
          if (linkedPlan) {
            linkedPlan.kbShareMode = "private";
            linkedPlan.kbOwnerUid = active.ownerUid || myUid;
            linkedPlan.kbExcludedUids = [];
          }
        }
        // クラウド共有から外してローカルへ戻す
        state.sharedKakeiboNotes = state.sharedKakeiboNotes.filter((n) => n.id !== active.id);
        const localCopy = {
          id: active.id,
          title: active.title,
          content: active.content || "",
          updatedAt: Date.now()
        };
        const idx = kakeiboNotes.findIndex((n) => n.id === active.id);
        if (idx >= 0) kakeiboNotes[idx] = localCopy;
        else kakeiboNotes.push(localCopy);
        saveKakeiboNotes();
        await persistHouseToCloud();
        document.getElementById("modal-kb-share").classList.add("hidden");
        renderPlanTab();
        renderKakeiboTab();
        showSnackbar("このノートを「自分だけ（非公開）」にしました");
      } else {
        const excludedUids = [];
        if (editingShareMode === "custom") {
          document.querySelectorAll("#kb-share-members-list [data-share-uid]").forEach((chk) => {
            if (!chk.checked) excludedUids.push(chk.dataset.shareUid);
          });
        }
        if (String(active.id).startsWith("kb_plan_")) {
          const pid = String(active.id).slice("kb_plan_".length);
          const linkedPlan = state.plans.find((p) => p.id === pid);
          if (linkedPlan) {
            linkedPlan.kbShareMode = editingShareMode;
            linkedPlan.kbOwnerUid = active.ownerUid || myUid;
            linkedPlan.kbExcludedUids = excludedUids;
          }
        }
        const sharedObj = {
          id: active.id,
          kind: "kb_note",
          title: active.title,
          content: active.content || "",
          ownerUid: active.ownerUid || myUid,
          shareMode: editingShareMode,
          excludedUids,
          updatedAt: Date.now()
        };
        const sIdx = state.sharedKakeiboNotes.findIndex((n) => n.id === active.id);
        if (sIdx >= 0) state.sharedKakeiboNotes[sIdx] = sharedObj;
        else state.sharedKakeiboNotes.push(sharedObj);
        // ローカル側の重複を外す
        kakeiboNotes = kakeiboNotes.filter((n) => n.id !== active.id);
        saveKakeiboNotes();
        await persistHouseToCloud();
        document.getElementById("modal-kb-share").classList.add("hidden");
        renderPlanTab();
        renderKakeiboTab();
        showSnackbar(
          editingShareMode === "family"
            ? "このノートを家族みんなに共有しました！"
            : "共有するメンバーを設定しました！"
        );
      }
    });

    document.getElementById("kb-btn-new-note").addEventListener("click", () => {
      document.getElementById("kb-new-title").value = defaultKakeiboTitle();
      document.getElementById("modal-kb-new").classList.remove("hidden");
    });

    document.getElementById("kb-new-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("kb-new-title").value.trim();
      if (!title) return;
      const created = { id: uid("kb"), title, content: "", updatedAt: Date.now() };
      kakeiboNotes.push(created);
      selectedKakeiboNoteId = created.id;
      saveKakeiboNotes();
      document.getElementById("modal-kb-new").classList.add("hidden");
      renderKakeiboTab();
      showSnackbar(`ノート「${title}」を作成しました`);
    });

    // 初回ログイン使い方ガイド＆設定からの再表示
    document.getElementById("btn-open-tutorial").addEventListener("click", () => {
      document.getElementById("modal-settings").classList.add("hidden");
      openTutorialModal();
    });
    document.getElementById("btn-tut-skip").addEventListener("click", closeTutorialModal);
    document.getElementById("btn-tut-prev").addEventListener("click", () => {
      if (tutorialIndex > 0) {
        tutorialIndex -= 1;
        renderTutorialSlide();
      }
    });
    document.getElementById("btn-tut-next").addEventListener("click", () => {
      if (tutorialIndex < TUTORIAL_SLIDES.length - 1) {
        tutorialIndex += 1;
        renderTutorialSlide();
      } else {
        closeTutorialModal();
      }
    });

    // 共通削除確認ダイアログ OKボタン
    document.getElementById("btn-confirm-delete-ok").addEventListener("click", async () => {
      document.getElementById("modal-confirm-delete").classList.add("hidden");
      const fn = pendingConfirmDeleteAction;
      pendingConfirmDeleteAction = null;
      if (typeof fn === "function") await fn();
    });

    document.getElementById("kb-btn-delete-note").addEventListener("click", () => {
      const visible = getVisibleKakeiboNotes();
      if (visible.length <= 1) return;
      const active = getActiveKakeiboNote();
      askConfirmDelete("ノートを削除しますか？", `家計簿ノート「${active.title}」を削除します。この操作は取り消せません。`, async () => {
        if (isNoteCloudShared(active)) {
          state.sharedKakeiboNotes = state.sharedKakeiboNotes.filter((n) => n.id !== active.id);
          await persistHouseToCloud();
        } else {
          kakeiboNotes = kakeiboNotes.filter((n) => n.id !== active.id);
          saveKakeiboNotes();
        }
        const remaining = getVisibleKakeiboNotes();
        selectedKakeiboNoteId = remaining[0] ? remaining[0].id : "";
        renderKakeiboTab();
        showSnackbar(`ノート「${active.title}」を削除しました`);
      });
    });

    // 家計簿：残高自動連携トグル
    document.getElementById("kb-sync-toggle").addEventListener("change", (e) => {
      const enabled = e.target.checked;
      setKakeiboBalanceSyncEnabled(enabled);
      showSnackbar(enabled ? "家計簿との自動連携をオンにしました" : "家計簿との自動連携をオフにしました");
    });
    document.getElementById("rcp-preview-img").addEventListener("click", () => {
      if (pendingReceiptThumb) openPhotoModal(pendingReceiptThumb);
    });
    document.querySelectorAll("#rcp-mode-chips .m3-chip").forEach((chip) => {
      chip.addEventListener("click", () => setReceiptMode(chip.dataset.rcpMode));
    });
    document.getElementById("rcp-btn-add-item").addEventListener("click", () => {
      pendingReceiptItems.push({ name: "", amount: 0 });
      renderReceiptItemsEditor();
    });
    document.getElementById("rcp-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const linesToAdd = [];
      let savedLabel = "レシート";
      let savedAmount = 0;

      if (pendingReceiptMode === "items") {
        const valid = pendingReceiptItems.filter((it) => it.amount > 0);
        if (valid.length === 0) {
          showSnackbar("金額が入力された明細がありません");
          return;
        }
        valid.forEach((it) => {
          const nm = (it.name || "買い物").trim();
          linesToAdd.push(`${nm} ${it.amount}`);
          savedAmount += it.amount;
        });
        savedLabel = (document.getElementById("rcp-store-input").value.trim() || valid[0].name || "レシート");
      } else {
        const store = document.getElementById("rcp-store-input").value.trim() || "レシート";
        const amount = parseInt(document.getElementById("rcp-amount-input").value, 10);
        const cat = document.getElementById("rcp-cat-select").value;
        if (!Number.isFinite(amount) || amount <= 0) {
          showSnackbar("合計金額を入力してください");
          return;
        }
        const label = cat && !store.includes(cat) ? `${cat} ${store}` : store;
        linesToAdd.push(`${label} ${amount}`);
        savedLabel = store;
        savedAmount = amount;
      }

      const active = getActiveKakeiboNote();
      const prefix = active.content && !active.content.endsWith("\n") ? "\n" : "";
      active.content = (active.content || "") + prefix + linesToAdd.join("\n");
      active.updatedAt = Date.now();

      if (pendingReceiptThumb) {
        if (!Array.isArray(active.receipts)) active.receipts = [];
        active.receipts.unshift({
          id: uid("rcp"),
          thumb: pendingReceiptThumb,
          label: savedLabel,
          amount: savedAmount,
          createdAt: Date.now(),
        });
        // localStorage 容量節約のため最新6枚まで保持
        if (active.receipts.length > 6) active.receipts = active.receipts.slice(0, 6);
      }

      saveKakeiboNotes();

      // わかし残高からも引き落とし＆通帳へ記録（チェックON時）
      const shouldDeduct = document.getElementById("rcp-deduct-balance").checked;
      const me = currentUser();
      let deductedMsg = "";
      if (shouldDeduct && me && savedAmount > 0) {
        me.balance = Math.max(0, (me.balance || 0) - savedAmount);
        addTransaction(me.id, "out", "receipt_long", savedLabel, "家計簿レシート支出", savedAmount);
        await persistHouseToCloud();
        deductedMsg = "・残高にも反映しました";
      }

      document.getElementById("sheet-receipt").classList.add("hidden");
      renderAll();
      showSnackbar(`レシート（¥${fmt(savedAmount)}）を家計簿に追加しました${deductedMsg}！`);
    });

    // 通帳：お金を追加・記録（子どもは自分の財布の現金のみ／親は家族のおうち口座の預かり・受け渡しを写真つきで記録）
    let addMoneyWallet = "real";
    let addMoneyDir = "in";
    let pendingAddMoneyPhoto = null;

    function syncAddMoneyUi() {
      const me = currentUser();
      const isParent = me.role === "parent";
      if (!isParent) addMoneyWallet = "real";

      const appChip = document.getElementById("chip-money-wallet-app");
      if (appChip) appChip.classList.toggle("hidden", !isParent);
      const walletGroup = document.getElementById("add-money-wallet-group");
      if (walletGroup) walletGroup.classList.toggle("hidden", !isParent);

      const memberWrap = document.getElementById("add-money-target-member-wrap");
      const memberSelect = document.getElementById("add-money-target-member");
      if (memberWrap && memberSelect) {
        const showMember = isParent && addMoneyWallet === "app";
        memberWrap.classList.toggle("hidden", !showMember);
        if (showMember) {
          const allMembers = Object.values(state.users);
          const childrenFirst = [...allMembers].sort((a, b) => (a.role === "parent" ? 1 : -1) - (b.role === "parent" ? 1 : -1));
          memberSelect.innerHTML = childrenFirst
            .map((u) => `<option value="${u.id}">${escapeHtml(u.name)}（現在 🏧 ${fmt(u.balance)}円）</option>`)
            .join("");
        }
      }

      const photoLbl = document.getElementById("add-money-photo-label");
      const photoBtnTxt = document.getElementById("add-money-photo-btn-text");
      if (photoLbl) {
        photoLbl.textContent =
          addMoneyWallet === "app"
            ? "現金の証拠写真（親子のやり取りは必須📷）"
            : "証拠写真・レシート写真（任意📷）";
      }
      if (photoBtnTxt) {
        photoBtnTxt.textContent =
          addMoneyWallet === "app"
            ? addMoneyDir === "in"
              ? "預かった現金の写真を撮る（必須）"
              : "渡した現金の写真を撮る（必須）"
            : "現金・レシートの写真を撮る";
      }

      const inChip = document.querySelector('#add-money-dir-chips [data-money-dir="in"]');
      const outChip = document.querySelector('#add-money-dir-chips [data-money-dir="out"]');
      if (inChip && outChip) {
        if (addMoneyWallet === "app") {
          inChip.innerHTML = `<span class="ms chip-check">check</span>＋ お金を預かる・入金`;
          outChip.innerHTML = `<span class="ms chip-check">check</span>− お金を渡す・出金`;
        } else {
          inChip.innerHTML = `<span class="ms chip-check">check</span>＋ お金を追加（もらった・入金）`;
          outChip.innerHTML = `<span class="ms chip-check">check</span>− お金を使った（買い物・支出）`;
        }
      }

      const syncKbRow = document.getElementById("add-money-sync-kb-row");
      if (syncKbRow) syncKbRow.classList.toggle("hidden", addMoneyWallet !== "real");

      document.querySelectorAll("#add-money-wallet-chips .m3-chip").forEach((c) => {
        c.classList.toggle("active", c.dataset.moneyWallet === addMoneyWallet);
      });
      document.querySelectorAll("#add-money-dir-chips .m3-chip").forEach((c) => {
        c.classList.toggle("active", c.dataset.moneyDir === addMoneyDir);
      });
    }

    function openAddMoneySheet(defaultWallet = "real") {
      const me = currentUser();
      const isParent = me.role === "parent";
      // 子どもが「おうち口座」ボタンを押したときは写真管理シート（「親からお金をもらう」）を開く
      if (!isParent && defaultWallet === "app") {
        openCashoutSheet("withdraw");
        return;
      }
      addMoneyWallet = isParent ? defaultWallet : "real";
      addMoneyDir = "in";
      pendingAddMoneyPhoto = null;
      const photoInput = document.getElementById("add-money-photo");
      if (photoInput) photoInput.value = "";
      const prevWrap = document.getElementById("add-money-photo-preview-wrap");
      if (prevWrap) prevWrap.classList.add("hidden");

      document.getElementById("add-money-sheet-title").textContent =
        addMoneyWallet === "app" ? "📷 家族のおうち口座（預かり・受け渡し）" : "👛 財布の現金を記録";
      document.getElementById("add-money-amount").value = "";
      document.getElementById("add-money-memo").value = "";
      const kbChk = document.getElementById("add-money-sync-kb");
      if (kbChk) kbChk.checked = isKakeiboBalanceSyncEnabled();
      syncAddMoneyUi();
      document.getElementById("sheet-add-money").classList.remove("hidden");
    }

    document.getElementById("btn-add-app-money").addEventListener("click", () => openAddMoneySheet("app"));
    const depAppBtn = document.getElementById("btn-deposit-app-money");
    if (depAppBtn) {
      depAppBtn.addEventListener("click", () => openCashoutSheet("deposit"));
    }
    document.getElementById("btn-add-real-money").addEventListener("click", () => openAddMoneySheet("real"));

    document.getElementById("add-money-photo").addEventListener("change", (e) => {
      compressPhotoFile(e.target.files[0], (dataUrl) => {
        pendingAddMoneyPhoto = dataUrl;
        document.getElementById("add-money-photo-preview").src = pendingAddMoneyPhoto;
        document.getElementById("add-money-photo-preview-wrap").classList.remove("hidden");
      });
    });
    document.getElementById("btn-remove-add-money-photo").addEventListener("click", () => {
      pendingAddMoneyPhoto = null;
      document.getElementById("add-money-photo").value = "";
      document.getElementById("add-money-photo-preview-wrap").classList.add("hidden");
    });

    document.querySelectorAll("#add-money-wallet-chips .m3-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        if (currentUser().role !== "parent" && chip.dataset.moneyWallet === "app") return;
        addMoneyWallet = chip.dataset.moneyWallet;
        document.getElementById("add-money-sheet-title").textContent =
          addMoneyWallet === "app" ? "📷 家族のおうち口座（預かり・受け渡し）" : "👛 財布の現金を記録";
        syncAddMoneyUi();
      });
    });

    document.querySelectorAll("#add-money-dir-chips .m3-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        addMoneyDir = chip.dataset.moneyDir;
        syncAddMoneyUi();
      });
    });

    document.querySelectorAll("#add-money-presets [data-money-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inp = document.getElementById("add-money-amount");
        const cur = Number(inp.value) || 0;
        inp.value = String(cur + Number(btn.dataset.moneyPreset));
      });
    });

    document.getElementById("add-money-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const me = currentUser();
      const isParent = me.role === "parent";
      const amount = Math.round(Number(document.getElementById("add-money-amount").value) || 0);
      const memo = document.getElementById("add-money-memo").value.trim();
      if (!Number.isFinite(amount) || amount <= 0) {
        showSnackbar("1円以上の金額を入力してください");
        return;
      }

      if (addMoneyWallet === "app") {
        if (!isParent) {
          showSnackbar("おうち口座の残高追加は親（管理者）のみ行えます");
          return;
        }
        if (!pendingAddMoneyPhoto) {
          showSnackbar("お金を預かるとき・渡すときは証拠写真を撮ってください📷");
          return;
        }
        const targetId = document.getElementById("add-money-target-member").value || me.id;
        const targetUser = state.users[targetId] || me;
        const curBal = Number(targetUser.balance) || 0;
        if (addMoneyDir === "out" && curBal < amount) {
          showSnackbar(`${targetUser.name}のおうち口座残高が不足しています`);
          return;
        }

        const directCoId = uid("co");
        state.cashouts.unshift({
          id: directCoId,
          kind: "direct",
          directDir: addMoneyDir,
          fromId: targetUser.id,
          method: addMoneyDir === "in" ? "親が現金預かり" : "親から現金手渡し",
          amount,
          memo,
          status: "completed",
          placedPhoto: pendingAddMoneyPhoto,
          placedNote:
            memo ||
            (addMoneyDir === "in"
              ? `${me.name}が現金を預かりました`
              : `${me.name}が現金を渡しました`),
          placedAt: Date.now(),
          createdAt: Date.now()
        });

        targetUser.balance = addMoneyDir === "in" ? curBal + amount : curBal - amount;
        if (addMoneyDir === "out" && targetUser.id !== me.id) {
          targetUser.realCash = (Number(targetUser.realCash) || 0) + amount;
          addTransaction(
            targetUser.id,
            "in",
            "account_balance_wallet",
            memo || `${me.name}からもらった現金`,
            "👛 財布の現金（証拠写真あり）",
            amount,
            { cashoutId: directCoId, isTransfer: true }
          );
        }
        addTransaction(
          targetUser.id,
          addMoneyDir,
          addMoneyDir === "in" ? "savings" : "local_atm",
          memo || (addMoneyDir === "in" ? `${me.name}にお金を預けました` : `${me.name}からお金をもらいました`),
          "🏧 おうち口座（証拠写真あり）",
          amount,
          { cashoutId: directCoId, isTransfer: addMoneyDir === "out" }
        );

        pendingAddMoneyPhoto = null;
        document.getElementById("sheet-add-money").classList.add("hidden");
        await persistHouseToCloud();
        playCoinSound();
        renderAll();
        showSnackbar(
          `証拠写真つきで ${targetUser.name}のおうち口座に ${addMoneyDir === "in" ? "+" : "-"}${fmt(amount)}円 を記録しました！`
        );
        return;
      }

      // 自分の財布の現金（リアルのお金）
      const curReal = Number(me.realCash) || 0;
      if (addMoneyDir === "out" && curReal < amount) {
        showSnackbar("財布の現金が不足しています");
        return;
      }
      me.realCash = addMoneyDir === "in" ? curReal + amount : curReal - amount;
      const cleanLabel = memo || (addMoneyDir === "in" ? "現金収入" : "現金支出");
      addTransaction(
        me.id,
        addMoneyDir,
        "account_balance_wallet",
        cleanLabel,
        "👛 財布の現金",
        amount,
        pendingAddMoneyPhoto ? { photo: pendingAddMoneyPhoto } : null
      );

      // 家計簿ノートへ自動1行追記（チェックON時）
      const syncKb = document.getElementById("add-money-sync-kb");
      if (syncKb && syncKb.checked) {
        const active = getActiveKakeiboNote();
        if (active) {
          const kbLine = addMoneyDir === "in" ? `${cleanLabel} +${amount}` : `${cleanLabel} ${amount}`;
          const prefix = active.content && !active.content.endsWith("\n") ? "\n" : "";
          active.content = (active.content || "") + prefix + kbLine;
          active.updatedAt = Date.now();
          if (isNoteCloudShared(active)) {
            scheduleSharedKakeiboSave();
          } else {
            saveKakeiboNotes();
          }
        }
      }

      pendingAddMoneyPhoto = null;
      document.getElementById("sheet-add-money").classList.add("hidden");
      await persistHouseToCloud();
      playCoinSound();
      renderAll();
      showSnackbar(`👛 財布の現金に ${addMoneyDir === "in" ? "+" : "-"}${fmt(amount)}円 を記録しました！`);
    });

    document.querySelectorAll("#history-filters .m3-chip").forEach((b) => {
      b.addEventListener("click", () => {
        activeHistoryFilter = b.dataset.filter;
        renderHistoryTab();
      });
    });

    // 設定モーダル：学生／大人切替＆その他入力（子どもによる勝手な親昇格を防止）
    document.querySelectorAll("#set-group-chips .m3-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        if (chip.dataset.setGroup === "adult" && !canManageHouse()) {
          showSnackbar("親（管理者）への変更は家のオーナーまたは親アカウントのみ可能です");
          return;
        }
        setGroup = chip.dataset.setGroup;
        document.querySelectorAll("#set-group-chips .m3-chip").forEach((c) => {
          c.classList.toggle("active", c.dataset.setGroup === setGroup);
        });
        populateProfileSelect(
          setGroup,
          document.getElementById("set-detail-select"),
          document.getElementById("set-detail-label"),
          document.getElementById("set-other-wrap"),
          document.getElementById("set-other-input"),
          ""
        );
      });
    });

    document.getElementById("set-detail-select").addEventListener("change", (e) => {
      document.getElementById("set-other-wrap").classList.toggle("hidden", e.target.value !== "__other__");
    });

    document.getElementById("settings-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const isManager = canManageHouse();
      const familyName = isManager
        ? document.getElementById("set-family-name").value.trim() || "マイホーム"
        : state.family.name;
      const nickname = document.getElementById("set-nickname").value.trim() || currentUser().name;
      const birthday = document.getElementById("set-birthday").value || currentUser().birthday || "";
      const sel = document.getElementById("set-detail-select");
      const oth = document.getElementById("set-other-input");
      if (sel.value === "__other__" && !oth.value.trim()) {
        showSnackbar("その他の内容を入力してください");
        return;
      }
      const effectiveGroup = !isManager && setGroup === "adult" ? "student" : setGroup;
      const resolved = resolveProfileChoice(effectiveGroup, sel, oth);
      const age = calculateAgeFromBirthday(birthday) ?? currentUser().age ?? state.auth.age;
      const isParent = isManager && resolved.studentType === "parent";

      state.family.name = familyName;
      state.auth.displayName = nickname;
      state.auth.birthday = birthday;
      state.auth.age = age;
      state.auth.studentType = isParent ? "parent" : resolved.studentType === "parent" ? "junior" : resolved.studentType;
      state.auth.occupation = resolved.occupation;

      const me = state.users[state.currentUserId];
      if (me) {
        me.name = nickname;
        me.initial = nickname.slice(0, 1);
        me.birthday = birthday;
        me.age = age;
        me.studentType = state.auth.studentType;
        me.occupation = resolved.occupation;
        me.role = isParent ? "parent" : "child";
        me.roleLabel = `${resolved.occupation}${age !== null ? `・${age}歳` : ""}`;
      }

      document.getElementById("modal-settings").classList.add("hidden");
      await persistHouseToCloud();
      await saveUserProfileDoc(state.family.inviteCode);
      renderAll();
      showSnackbar("プロフィール設定を保存しました");
    });

    document.getElementById("btn-reset-demo").addEventListener("click", () => {
      if (!canManageHouse()) {
        showSnackbar("データの初期化は親（管理者）のみ行えます");
        return;
      }
      askConfirmDelete(
        "家のデータを初期状態に戻しますか？",
        "家族全員のおうち口座残高・財布の現金・お手伝い・履歴をすべて0円・空にリセットします。この操作は取り消せません。",
        async () => {
          Object.values(state.users).forEach((u) => {
            u.balance = 0;
            u.realCash = 0;
            u.savings = 0;
            u.totalEarned = 0;
          });
          state.quests = [];
          state.requests = [];
          state.cashouts = [];
          state.transactions = [];
          document.getElementById("modal-settings").classList.add("hidden");
          await persistHouseToCloud();
          switchTab("tab-home");
          showSnackbar("家のデータを0円・履歴なしに初期化しました");
        }
      );
    });

    document.querySelectorAll("[data-close]").forEach((b) => {
      b.addEventListener("click", () => document.getElementById(b.dataset.close).classList.add("hidden"));
    });

    document.querySelectorAll(".sheet-backdrop, .modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.classList.add("hidden");
      });
    });
  }

  initFirebase();
  initEvents();
  startLpAutoSlide();
  renderAll();
})();
