"use strict";

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const menuButton = document.querySelector(".menu-toggle");
const menu = document.querySelector(".nav");
const navigation = [...menu.querySelectorAll("a")];
const header = document.querySelector(".header");
const mobileNavigation = window.matchMedia("(max-width: 760px)");

function toggleMenu(open) {
  menuButton.setAttribute("aria-expanded", open);
  menuButton.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  menu.classList.toggle("is-open", open);
}

menuButton.addEventListener("click", () => {
  toggleMenu(menuButton.getAttribute("aria-expanded") !== "true");
});
navigation.forEach((link) => link.addEventListener("click", () => toggleMenu(false)));
mobileNavigation.addEventListener("change", () => toggleMenu(false));
document.addEventListener("click", (event) => {
  if (menuButton.getAttribute("aria-expanded") === "true" && !header.contains(event.target)) {
    toggleMenu(false);
  }
});
document.querySelectorAll('a[href="#inicio"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (window.location.hash !== "#inicio") window.location.hash = "inicio";
    window.scrollTo({ top: 0, behavior: motionPreference.matches ? "instant" : "smooth" });
  });
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
    toggleMenu(false);
    menuButton.focus();
  }
});

const destinations = navigation.map((link) => document.querySelector(link.hash));
function updateNavigation() {
  let current = 0;
  const marker = header.offsetHeight + Math.min(window.innerHeight * .36, 230);
  destinations.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= marker) current = index;
  });
  const page = document.documentElement;
  if (window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 2) {
    current = navigation.length - 1;
  }
  navigation.forEach((link, index) => {
    if (index === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll", updateNavigation, { passive: true });
window.addEventListener("resize", updateNavigation);
updateNavigation();

if ("IntersectionObserver" in window && !motionPreference.matches) {
  const reveal = new IntersectionObserver((entries, observer) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.classList.add("is-visible");
      observer.unobserve(target);
    });
  }, { threshold: .08 });
  document.querySelectorAll("[data-reveal]").forEach((element) => reveal.observe(element));
  document.documentElement.classList.add("motion-ready");
}

// Original implementation of the sliding-label interaction from Details Vault.
document.querySelectorAll(".slide-text").forEach((label) => {
  const text = label.textContent;
  const original = document.createElement("span");
  const duplicate = document.createElement("span");
  original.textContent = duplicate.textContent = text;
  duplicate.setAttribute("aria-hidden", "true");
  label.replaceChildren(original, duplicate);
});

// Original implementation based on Bencho's Stories interaction.
const storyButtons = [...document.querySelectorAll("[data-story]")];
const storyDescriptions = [
  "Mão segurando um halter no salão de musculação.",
  "Atleta treinando com corda naval.",
  "Salão da academia com estações de agachamento.",
  "Profissional acompanhando uma atleta durante o agachamento.",
];
const storyDialog = document.querySelector("#story-viewer");
const storyPhoto = document.querySelector("#story-photo");
const storyTitle = document.querySelector("#story-title");
const storyPause = document.querySelector("#story-pause");
const storyPrevious = document.querySelector(".story-control--prev");
const storyNext = document.querySelector(".story-control--next");
const progressContainer = document.querySelector("#story-progress");
const storyDuration = 6500;
const progressBars = storyButtons.map(() => {
  const segment = document.createElement("span");
  const fill = document.createElement("i");
  segment.append(fill);
  progressContainer.append(segment);
  return fill;
});

let storyIndex = 0;
let paused = false;
let held = false;
let frameId = 0;
let elapsed = 0;
let previousTime = null;
let storyOpener = null;
let touchStart = null;

function renderStory() {
  const card = storyButtons[storyIndex];
  storyPhoto.classList.remove("story-enter");
  void storyPhoto.offsetWidth;
  storyPhoto.src = card.querySelector("img").src;
  storyPhoto.alt = storyDescriptions[storyIndex];
  storyPhoto.classList.add("story-enter");
  storyTitle.textContent = card.querySelector(".story-label").textContent;
  storyPrevious.disabled = storyIndex === 0;
  storyNext.setAttribute("aria-label", storyIndex === storyButtons.length - 1 ? "Concluir stories" : "Próximo story");
  elapsed = 0;
  previousTime = null;
  progressBars.forEach((bar, index) => {
    bar.style.transform = index < storyIndex ? "scaleX(1)" : "scaleX(0)";
  });
}

function changeStory(step) {
  const next = storyIndex + step;
  if (next < 0) return;
  if (next >= storyButtons.length) {
    storyDialog.close();
    return;
  }
  storyIndex = next;
  if (next === 0 && document.activeElement === storyPrevious) storyNext.focus();
  renderStory();
}

function tickStory(now) {
  if (!storyDialog.open) return;
  if (!paused && !held && !document.hidden) {
    if (previousTime !== null) elapsed += now - previousTime;
    progressBars[storyIndex].style.transform = "scaleX(" + Math.min(1, elapsed / storyDuration) + ")";
    if (elapsed >= storyDuration) changeStory(1);
  }
  previousTime = storyDialog.open ? now : null;
  if (storyDialog.open) frameId = window.requestAnimationFrame(tickStory);
}

function setPaused(value) {
  paused = value;
  storyPause.textContent = paused ? "▶" : "Ⅱ";
  storyPause.setAttribute("aria-label", paused ? "Reproduzir stories" : "Pausar stories");
  storyPause.setAttribute("aria-pressed", paused);
  previousTime = null;
}

storyButtons.forEach((card, index) => {
  card.addEventListener("click", () => {
    storyOpener = card;
    storyIndex = index;
    held = false;
    touchStart = null;
    setPaused(motionPreference.matches);
    renderStory();
    storyDialog.showModal();
    frameId = window.requestAnimationFrame(tickStory);
  });
});
storyPause.addEventListener("click", () => setPaused(!paused));
document.querySelector("#story-close").addEventListener("click", () => storyDialog.close());
storyPrevious.addEventListener("click", () => changeStory(-1));
storyNext.addEventListener("click", () => changeStory(1));
storyDialog.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    changeStory(event.key === "ArrowLeft" ? -1 : 1);
  }
});
storyDialog.addEventListener("pointerdown", (event) => {
  if (event.target === storyDialog || event.target.closest("button")) return;
  held = true;
  touchStart = event.clientX;
});
window.addEventListener("pointerup", (event) => {
  if (touchStart !== null && storyDialog.open && Math.abs(event.clientX - touchStart) > 45) {
    changeStory(event.clientX < touchStart ? 1 : -1);
  }
  if (held) previousTime = null;
  held = false;
  touchStart = null;
});
window.addEventListener("pointercancel", () => {
  held = false;
  touchStart = null;
  previousTime = null;
});
document.addEventListener("visibilitychange", () => { previousTime = null; });
storyDialog.addEventListener("close", () => {
  window.cancelAnimationFrame(frameId);
  storyOpener?.focus();
});

const planDialog = document.querySelector("#plan-viewer");
const planTitle = document.querySelector("#plan-title");
const planSummary = document.querySelector("#plan-summary");
const plans = {
  mensal: ["Mensal", "1 mês · R$ 119,90 no período"],
  trimestral: ["Trimestral", "3 meses · R$ 99,90 por mês · R$ 299,70 no período"],
  semestral: ["Semestral", "6 meses · R$ 89,90 por mês · R$ 539,40 no período"],
};

document.querySelectorAll("[data-plan]").forEach((button) => {
  button.addEventListener("click", () => {
    const [title, summary] = plans[button.dataset.plan];
    planTitle.textContent = "Plano " + title;
    planSummary.textContent = summary;
    planDialog.showModal();
  });
});
document.querySelector(".plan-close").addEventListener("click", () => planDialog.close());
document.querySelector("#plan-schedule").addEventListener("click", () => {
  planDialog.close();
  requestAnimationFrame(() => document.querySelector("[role='tab'][aria-selected='true']").focus({ preventScroll: true }));
});
[storyDialog, planDialog].forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
});

const dayTabs = document.querySelector(".day-tabs");
const dayButtons = [...dayTabs.querySelectorAll("[data-day]")];
const dayHours = document.querySelector("#day-hours");
const schedulePanel = document.querySelector("#schedule-content");
const rowHeader = document.querySelector(".schedule-row--head");
const scheduleRows = document.querySelector("#schedule-rows");

const strengthShifts = [
  ["Manhã", "06:00 – 12:00", "Marina Costa", "Musculação"],
  ["Tarde", "12:00 – 17:00", "Diego Almeida", "Musculação"],
  ["Noite", "17:00 – 22:00", "Renata Lima", "Musculação"],
];
const functionalShifts = [
  ...strengthShifts,
  ["Aula", "19:00 – 19:50", "Rafael Santos", "Funcional"],
];
const daySchedule = [
  ["6h às 22h", strengthShifts],
  ["6h às 22h", functionalShifts],
  ["6h às 22h", strengthShifts],
  ["6h às 22h", functionalShifts],
  ["6h às 22h", strengthShifts],
  ["8h às 14h", [
    ["Manhã", "08:00 – 11:00", "Diego Almeida", "Musculação"],
    ["Fim da manhã", "11:00 – 14:00", "Marina Costa", "Musculação"],
  ]],
  ["Fechado", []],
];

function makeScheduleRow(details, index) {
  const [shift, time, professional, activity] = details;
  const row = document.createElement("div");
  const shiftCell = document.createElement("strong");
  const timeCell = document.createElement("span");
  const professionalCell = document.createElement("span");
  const name = document.createElement("strong");
  const specialty = document.createElement("small");
  row.className = "schedule-row row-enter";
  row.style.setProperty("--order", index);
  shiftCell.textContent = shift;
  timeCell.textContent = time;
  name.textContent = professional;
  specialty.textContent = activity;
  professionalCell.append(name, specialty);
  row.append(shiftCell, timeCell, professionalCell);
  return row;
}

function selectDay(index) {
  const [hours, shifts] = daySchedule[index];
  dayButtons.forEach((button, i) => {
    button.setAttribute("aria-selected", i === index);
    button.tabIndex = i === index ? 0 : -1;
  });
  dayTabs.style.setProperty("--active-day", index);
  dayHours.textContent = hours;
  schedulePanel.setAttribute("aria-labelledby", dayButtons[index].id);
  rowHeader.hidden = shifts.length === 0;
  if (shifts.length) {
    scheduleRows.replaceChildren(...shifts.map(makeScheduleRow));
  } else {
    const closed = document.createElement("p");
    closed.className = "schedule-closed row-enter";
    closed.textContent = "A academia fica fechada aos domingos. O salão reabre na segunda-feira às 6h.";
    scheduleRows.replaceChildren(closed);
  }
}

dayButtons.forEach((button, index) => {
  button.addEventListener("click", () => selectDay(index));
  button.addEventListener("keydown", (event) => {
    const last = dayButtons.length - 1;
    const nextByKey = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last,
    };
    const next = nextByKey[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    selectDay(next);
    dayButtons[next].focus();
  });
});
