(() => {
  const DATES = ["2026-12-17"];
  const labels = new Map(DATES.map((date) => [date, `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`]));
  const config = window.APP_CONFIG || {};
  const configured = config.supabaseUrl && !config.supabaseUrl.startsWith("YOUR_") && config.supabaseAnonKey && !config.supabaseAnonKey.startsWith("YOUR_");
  const client = configured && window.supabase ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey) : null;
  const $ = (selector) => document.querySelector(selector);
  const applicationView = $("#application-view");
  const adminView = $("#admin-view");
  const adminMode = new URLSearchParams(window.location.search).get("admin") === "1";

  if (adminMode) {
    applicationView.hidden = true;
    adminView.hidden = false;
  }

  const setMessage = (element, message, success = false) => {
    element.textContent = message;
    element.classList.toggle("success", success);
  };

  $("#application-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const message = $("#form-message");
    const submit = form.querySelector("button[type=submit]");
    const dates = [...form.querySelectorAll('input[name="classDate"]:checked')].map((input) => input.value);
    if (!dates.length) {
      setMessage(message, "강의 날짜를 한 개 이상 선택해 주세요.");
      return;
    }
    if (!client) {
      setMessage(message, "아직 신청 접수를 설정하지 않았습니다. 관리자에게 문의해 주세요.");
      return;
    }
    const formData = new FormData(form);
    submit.disabled = true;
    setMessage(message, "신청서를 보내고 있습니다…");
    const { error } = await client.from("course_applications").insert({
      class_dates: dates,
      member_number: String(formData.get("memberNumber")).trim(),
      member_name: String(formData.get("memberName")).trim(),
      group_center: String(formData.get("groupCenter")).trim(),
      phone: String(formData.get("phone")).trim(),
    });
    submit.disabled = false;
    if (error) {
      setMessage(message, "신청서를 보내지 못했습니다. 잠시 후 다시 시도해 주세요.");
      return;
    }
    form.reset();
    setMessage(message, "신청이 접수되었습니다. 감사합니다.", true);
  });

  if (!adminMode) return;
  const loginPanel = $("#login-panel");
  const dashboardPanel = $("#dashboard-panel");
  const loginMessage = $("#login-message");
  const dashboardMessage = $("#dashboard-message");

  if (!client) {
    setMessage(loginMessage, "관리자 대시보드를 연결하려면 config.js에 Supabase 주소와 공개 키를 입력해 주세요.");
    $("#login-form").querySelector("button[type=submit]").disabled = true;
  }

  async function refreshDashboard() {
    setMessage(dashboardMessage, "신청 내역을 불러오는 중입니다…");
    const { data, error } = await client.from("course_applications").select("id, created_at, class_dates, member_number, member_name, phone, group_center").order("created_at", { ascending: false });
    if (error) {
      setMessage(dashboardMessage, "신청 내역을 불러오지 못했습니다. 관리자 권한과 데이터베이스 설정을 확인해 주세요.");
      return;
    }
    renderApplications(data || []);
    setMessage(dashboardMessage, "", true);
  }

  function renderApplications(applications) {
    const rows = $("#application-rows");
    rows.replaceChildren();
    $("#application-count").textContent = String(applications.length);
    $("#empty-state").hidden = applications.length > 0;
    for (const item of applications) {
      const tr = document.createElement("tr");
      const submitted = new Date(item.created_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
      const values = [submitted, (item.class_dates || []).map((date) => labels.get(date) || date).join(", "), item.member_number, item.member_name, item.group_center, item.phone];
      values.forEach((value, index) => {
        const td = document.createElement("td");
        td.textContent = value ?? "";
        if (index === 1) td.className = "date-cell";
        tr.append(td);
      });
      rows.append(tr);
    }
    const summary = $("#date-summary");
    summary.replaceChildren();
    for (const date of DATES) {
      const count = applications.filter((item) => (item.class_dates || []).includes(date)).length;
      const card = document.createElement("div");
      card.className = "summary-card";
      const title = document.createElement("span");
      title.textContent = labels.get(date);
      const total = document.createElement("strong");
      total.textContent = String(count);
      const unit = document.createElement("small");
      unit.textContent = "명";
      total.append(unit);
      card.append(title, total);
      summary.append(card);
    }
    $("#export-button").onclick = () => exportCsv(applications);
  }

  function exportCsv(applications) {
    const header = ["신청일", "강의 날짜", "회원번호", "회원명", "그룹/센터", "연락처"];
    const rows = applications.map((item) => [
      new Date(item.created_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }),
      (item.class_dates || []).map((date) => labels.get(date) || date).join(" / "),
      item.member_number,
      item.member_name,
      item.group_center,
      item.phone,
    ]);
    const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "12월_강의신청_명단.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  $("#login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client) return;
    const form = new FormData(event.currentTarget);
    const button = event.currentTarget.querySelector("button[type=submit]");
    button.disabled = true;
    setMessage(loginMessage, "로그인 중입니다…");
    const { error } = await client.auth.signInWithPassword({ email: form.get("email"), password: form.get("password") });
    button.disabled = false;
    if (error) setMessage(loginMessage, "로그인하지 못했습니다. 계정 정보와 관리자 등록을 확인해 주세요.");
  });

  $("#refresh-button").addEventListener("click", refreshDashboard);
  $("#logout-button").addEventListener("click", () => client.auth.signOut());
  let liveChannel = null;

function notifyNew(item) {
  setMessage(dashboardMessage, `🔔 새 신청이 접수되었습니다: ${item.member_name} (${item.group_center || "-"})`, true);
  document.title = "🔔 새 신청 접수";
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.value = 0.15;
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {}
}

function startLive() {
  if (liveChannel) return;
  liveChannel = client
    .channel("applications-live")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "course_applications" }, (payload) => {
      refreshDashboard().then(() => notifyNew(payload.new));
    })
    .subscribe();
}

function stopLive() {
  if (!liveChannel) return;
  client.removeChannel(liveChannel);
  liveChannel = null;
}

window.addEventListener("focus", () => { document.title = "12월 강의 신청"; });

client?.auth.onAuthStateChange((_event, session) => {
  const signedIn = Boolean(session);
  loginPanel.hidden = signedIn;
  dashboardPanel.hidden = !signedIn;
  if (signedIn) {
    refreshDashboard();
    startLive();
  } else {
    stopLive();
  }
});
})();
