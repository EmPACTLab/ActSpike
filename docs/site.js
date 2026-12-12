document.documentElement.classList.add("enhanced");

const pendingPaper = document.querySelector('.paper-link[href=""]');
if (pendingPaper) {
  pendingPaper.setAttribute("aria-disabled", "true");
  pendingPaper.addEventListener("click", event => event.preventDefault());
}

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.getElementById("site-nav");
function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  navigation.classList.toggle("is-open", open);
}
menuButton.hidden = false;
menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") === "false"));
navigation.addEventListener("click", event => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("click", event => {
  if (!event.target.closest(".masthead") || event.target.closest(".brand")) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && navigation.classList.contains("is-open")) {
    setMenu(false);
    menuButton.focus();
  }
});

const sections = Array.from(navigation.querySelectorAll("a"), link => ({
  link,
  section: document.querySelector(link.hash)
}));
let selectedSection;
function syncSection() {
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  let current;
  for (const item of sections) {
    if (!atEnd && item.section.getBoundingClientRect().top > window.innerHeight * .32) break;
    current = item;
  }
  if (current === selectedSection) return;
  selectedSection?.link.removeAttribute("aria-current");
  current?.link.setAttribute("aria-current", "location");
  selectedSection = current;
}
window.addEventListener("scroll", syncSection, {passive: true});
window.addEventListener("resize", syncSection);
syncSection();

const tablist = document.querySelector(".benchmark-tabs");
const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
function selectBenchmark(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
  }
}
for (const [index, tab] of tabs.entries()) {
  const panel = document.getElementById(tab.getAttribute("aria-controls"));
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  panel.tabIndex = 0;
  tab.addEventListener("click", () => selectBenchmark(tab));
  tab.addEventListener("keydown", event => {
    const targets = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    const target = tabs[targets[event.key]];
    selectBenchmark(target);
    target.focus();
  });
}
selectBenchmark(tabs[0]);
tablist.hidden = false;

const episode = document.getElementById("rollout-case");
const annFrames = document.getElementById("ann-frames");
const spikeFrames = document.getElementById("ours-frames");
function showEpisode() {
  const option = episode.selectedOptions[0];
  const details = option.dataset;
  const outcome = option.hasAttribute("data-both-succeed") ? "Success" : "Step limit";
  document.getElementById("case-title").textContent = details.label;
  document.getElementById("ann-outcome").textContent = outcome + " · " + details.ann + " steps";
  document.getElementById("ours-outcome").textContent = "Success · " + details.ours + " steps";
  for (const [frame, slug, name] of [[annFrames, "ann", "ANN"], [spikeFrames, "actspike", "ActSpike"]]) {
    frame.alt = "Four " + name + " keyframes from the " + details.label + " episode, in time order.";
    frame.src = "assets/rollouts/" + option.value + "-" + slug + ".webp";
  }
}
episode.addEventListener("change", showEpisode);
showEpisode();
episode.closest("label").hidden = false;

function isPlainClick(event) {
  return event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

const videos = Array.from(document.querySelectorAll("video"));
for (const video of videos) {
  const cover = document.querySelector('.demo-cover[aria-controls="' + video.id + '"]');
  const scenes = Array.from(document.querySelectorAll('[data-player="' + video.id + '"]'));
  let pendingTime = null;
  let currentScene;
  function syncScene() {
    let scene;
    for (const link of scenes) {
      if (Number(link.dataset.time) <= video.currentTime) scene = link;
    }
    if (currentScene === scene) return;
    currentScene?.removeAttribute("aria-current");
    scene?.setAttribute("aria-current", "time");
    currentScene = scene;
  }
  function seekToScene() {
    if (pendingTime !== null && video.readyState >= HTMLMediaElement.HAVE_METADATA) {
      video.currentTime = pendingTime;
      pendingTime = null;
    }
  }
  function showPlayer(time) {
    const opening = cover && !cover.hidden;
    if (opening) {
      cover.hidden = true;
      video.hidden = false;
    }
    pendingTime = time;
    seekToScene();
    video.play().catch(() => {
      // Keep the native controls accessible when the browser requires another tap.
      if (video.paused && !video.hidden) video.focus({preventScroll: true});
    });
    if (opening) video.focus({preventScroll: true});
    const bounds = video.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
      video.scrollIntoView({block: "center"});
    }
  }
  if (cover && video.canPlayType("video/mp4")) {
    video.hidden = true;
    cover.hidden = false;
    cover.addEventListener("click", () => showPlayer(0));
  }
  video.addEventListener("loadedmetadata", seekToScene);
  video.addEventListener("timeupdate", syncScene);
  video.addEventListener("play", () => {
    syncScene();
    for (const other of videos) {
      if (other !== video && !other.paused) other.pause();
    }
  });
  for (const link of scenes) {
    link.addEventListener("click", event => {
      if (!isPlainClick(event) || !video.canPlayType("video/mp4") || video.error) return;
      event.preventDefault();
      showPlayer(Number(link.dataset.time));
    });
  }
}

const dialog = document.querySelector(".figure-dialog");
if (typeof dialog.showModal === "function") {
  const enlargedImage = document.getElementById("zoom-image");
  const caption = document.getElementById("zoom-caption");
  const original = document.getElementById("original-figure");
  const closeButton = document.getElementById("close-figure");
  const zoomButton = document.getElementById("toggle-zoom");
  const viewport = dialog.querySelector(".dialog-image");
  function setZoom(zoomed) {
    viewport.classList.toggle("zoomed", zoomed);
    zoomButton.textContent = zoomed ? "Fit image" : "Zoom in";
    viewport.scrollTo(0, 0);
  }
  zoomButton.addEventListener("click", () => setZoom(!viewport.classList.contains("zoomed")));
  enlargedImage.addEventListener("click", event => {
    if (viewport.classList.contains("zoomed")) {
      setZoom(false);
      return;
    }
    const rect = enlargedImage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    setZoom(true);
    viewport.scrollTo(x * enlargedImage.clientWidth - viewport.clientWidth / 2,
                      y * enlargedImage.clientHeight - viewport.clientHeight / 2);
  });
  let opener;
  for (const link of document.querySelectorAll("[data-zoom]")) {
    link.addEventListener("click", event => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      opener = link;
      caption.textContent = link.dataset.caption || link.closest("figure").querySelector("figcaption").textContent;
      enlargedImage.alt = link.querySelector("img")?.alt || caption.textContent;
      enlargedImage.src = link.href;
      original.href = link.href;
      dialog.showModal();
      setZoom(false);
      closeButton.focus();
    });
  }
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => opener?.focus({preventScroll: true}));
}

// Render the static dot pattern only when the title area changes size.
const field = document.querySelector(".spike-field");
function drawField() {
  const width = field.clientWidth;
  const height = field.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  field.width = Math.round(width * ratio);
  field.height = Math.round(height * ratio);
  const context = field.getContext("2d");
  if (!context) return;
  context.scale(ratio, ratio);
  context.fillStyle = getComputedStyle(field).getPropertyValue("--mint");
  const reach = Math.min(width * .38, 680);
  const spacing = width < 700 ? 5 : 7;
  for (const side of [0, 1]) {
    for (let row = 0; row < 36; row++) {
      const layer = row / 35;
      for (let offset = 0; offset < reach; offset += spacing) {
        const t = offset / reach;
        const x = side ? width - offset : offset;
        const phase = 6 * t + layer * 2.8 + (side ? -1.4 : .8);
        const y = height * (.46 + .35 * layer + .18 * Math.sin(phase) + .08 * Math.sin(phase * 1.7 + layer));
        const visibility = Math.pow(1 - t, 1.5) * Math.sin(layer * Math.PI);
        context.globalAlpha = visibility * .72;
        context.beginPath();
        context.arc(x, y, 1.18 - t * .7, 0, Math.PI * 2);
        context.fill();
      }
    }
  }
}
if (typeof ResizeObserver === "function") new ResizeObserver(drawField).observe(field);
else drawField();
