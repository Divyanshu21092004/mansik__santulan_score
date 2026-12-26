const API_URL = "https://mansik-santulan-score-21.onrender.com/predict";
const $ = id => document.getElementById(id);
const title = (text, extra = "") => `<div class="title"><span>${text}</span>${extra}</div>`;

const chips = (section, name, label, list, selected) => $(section).insertAdjacentHTML("beforeend",
  `<div class="wide">${title(label)}<div class="chips">${list.map(v =>
  `<label><input type="radio" name="${name}" value="${v}" ${v === selected ? "checked" : ""}><span>${v}</span></label>`).join("")}</div></div>`);

const select = (section, name, label, list) => $(section).insertAdjacentHTML("beforeend",
  `<label>${title(label)}<select name="${name}">${list.map(v => `<option>${v}</option>`).join("")}</select></label>`);

const slider = (section, name, label, value, max = 24, step = 0.5) => $(section).insertAdjacentHTML("beforeend",
  `<label>${title(label, `<output id="${name}_out">${value}</output>`)}<input type="range" name="${name}" min="0" max="${max}" step="${step}" value="${value}"></label>`);

const number = (section, name, label, value, min, max = "") => $(section).insertAdjacentHTML("beforeend",
  `<label>${title(label)}<input type="number" name="${name}" value="${value}" min="${min}" max="${max}" step="1" required></label>`);

number("about", "age", "Age", 20, 10, 100);
select("about", "country", "Country", ["India","USA","Canada","Australia","UK","Germany","Mexico","Turkey","France","Other"]);
chips("about", "gender", "Gender", ["Male","Female"], "Male");
chips("about", "academic_level", "Academic level", ["High School","Undergraduate","Graduate"], "Undergraduate");

select("phone", "most_used_platform", "Most used platform", ["Instagram","YouTube","WhatsApp","Facebook","Snapchat","TikTok","Twitter","LinkedIn","LINE","KakaoTalk","VKontakte","WeChat"]);
number("phone", "daily_unlocks", "Daily phone unlocks", 60, 0);
slider("phone", "avg_daily_usage_hours", "Daily usage (hours)", 4);
chips("phone", "purpose_of_use", "Purpose of use", ["Entertainment","Education","Networking","News"], "Entertainment");

slider("routine", "study_hours", "Study hours", 4);
slider("routine", "sleep_hours_per_night", "Sleep per night (hours)", 7);
slider("routine", "physical_activity_hours", "Physical activity (hours)", 1);
chips("routine", "stress_level", "Stress level", ["Low","Medium","High","Very High"], "Medium");

const form = $("form"), btn = $("btn"), card = $("card");
const parts = [["sleep_hours_per_night","Sleep","#79d7ff"],["study_hours","Study","#ffc86b"],["avg_daily_usage_hours","Social media","#ff8fb1"],["physical_activity_hours","Activity","#83e6b8"]];

function drawDay() {
  const hours = parts.map(([name]) => Number(form.elements[name].value));
  const total = hours.reduce((a, b) => a + b, 0);
  const scale = Math.max(total, 24);
  $("bar").innerHTML = parts.map(([, , color], i) => `<i style="width:${hours[i] / scale * 100}%;background:${color}"></i>`).join("");
  $("legend").innerHTML = parts.map(([, label, color], i) => `<span><b style="background:${color}"></b>${label} ${hours[i]}h</span>`).join("")
    + `<span>${total > 24 ? "Total is over 24h (some may overlap)" : `Other ${24 - total}h`}</span>`;
}

function show(text, value, percent, state = "") {
  card.classList.remove("loading", "error");
  if (state) card.classList.add(state);
  $("score").textContent = value;
  $("arc").style.strokeDashoffset = 100 - percent;
  $("message").textContent = text;
}

form.addEventListener("input", e => {
  const out = $(e.target.name + "_out");
  if (out) out.textContent = e.target.value;
  drawDay();
  if (!btn.disabled) show("Press “Predict my score” to see your result.", "–", 0);
});

form.addEventListener("submit", async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  ["age","daily_unlocks","avg_daily_usage_hours","study_hours","physical_activity_hours","sleep_hours_per_night"]
    .forEach(key => data[key] = Number(data[key]));

  btn.disabled = true;
  btn.textContent = "Predicting…";
  show("Reading your daily balance…", "···", 0, "loading");
  if (window.innerWidth <= 850) card.scrollIntoView({behavior: "smooth"});

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(res.status === 422 ? "Some values are not valid. Check the form." : `Server error (${res.status}). Check the terminal.`);
    const value = (await res.json()).predicted_mental_health_score;
    // Gauge assumes a score out of 10
    show("This is a model estimate, not a medical diagnosis. If you are struggling, talk to someone you trust or a counsellor.",
      value.toFixed(2), Math.min(Math.max(value * 10, 0), 100));
  } catch (err) {
    show(err instanceof TypeError ? "Could not reach the server. Start uvicorn and try again." : err.message, "!", 0, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Predict my score";
  }
});

drawDay();
