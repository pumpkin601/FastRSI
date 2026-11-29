// Each thumbnail is a direct image link when the native figure viewer is unavailable.
(() => {
  const viewer = document.querySelector(".plate-viewer");
  if (!viewer || typeof viewer.showModal !== "function") return;
  const image = viewer.querySelector("img");
  const heading = viewer.querySelector("h2");
  const file = viewer.querySelector(".plate-file");
  const canvas = viewer.querySelector(".plate-canvas");
  const hint = viewer.querySelector(".plate-pan-hint");
  function updatePanHint() {
    const canPan = canvas.scrollWidth > canvas.clientWidth + 1;
    hint.hidden = !canPan;
    canvas.tabIndex = canPan ? 0 : -1;
  }
  function resetPlateView() {
    canvas.scrollTop = 0;
    canvas.scrollLeft = viewer.dataset.format === "ced" ? canvas.scrollWidth : 0;
    updatePanHint();
  }
  image.addEventListener("load", resetPlateView);
  window.addEventListener("resize", () => {
    if (viewer.open) updatePanHint();
  });
  for (const link of document.querySelectorAll("a[data-plate]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      heading.textContent = link.dataset.plate;
      image.src = file.href = link.href;
      image.alt = link.dataset.imageAlt || link.querySelector("img")?.alt || link.querySelector("small").textContent;
      viewer.dataset.format = link.dataset.format || (link.closest(".panel-index") ? "portrait" : "landscape");
      viewer.showModal();
      hint.textContent = viewer.dataset.format === "ced"
        ? "Start at the execution records on the right. Scroll left to follow the updates."
        : "Scroll sideways to read the full figure.";
      resetPlateView();
    });
  }
  viewer.addEventListener("click", (event) => {
    if (event.target !== viewer) return;
    const box = viewer.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) viewer.close();
  });
})();

(() => {
  const player = document.querySelector("#recording-player");
  const tracks = [...document.querySelectorAll(".track")];
  const title = document.querySelector("#recording-title");
  const caption = document.querySelector("#recording-caption");
  const download = document.querySelector("#recording-download");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let active = tracks[0];
  let visible = false;
  let autoStart = !reduceMotion.matches;
  let version = 0;

  function tryPlay() {
    if (visible && !document.hidden) player.play().catch(() => {});
  }
  function syncVisibility() {
    if (!visible || document.hidden) {
      if (!player.paused) {
        autoStart = !reduceMotion.matches;
        player.pause();
      }
    } else if (autoStart) {
      autoStart = false;
      tryPlay();
    }
  }
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.25;
        syncVisibility();
      },
      { threshold: [0, 0.25] },
    );
    observer.observe(player);
  } else {
    visible = true;
    syncVisibility();
  }
  document.addEventListener("visibilitychange", syncVisibility);
  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) {
      autoStart = false;
      player.pause();
    }
  });
  for (const track of tracks) {
    track.addEventListener("click", () => {
      if (active === track) return;
      const request = ++version;
      active = track;
      const label = track.querySelector("strong").textContent;
      for (const item of tracks)
        item.setAttribute("aria-pressed", String(item === active));
      player.pause();
      player.poster = track.dataset.poster;
      player.src = track.dataset.file;
      player.setAttribute("aria-label", label + ", front and wrist views");
      title.textContent = label;
      caption.textContent = track.dataset.caption;
      download.href = track.dataset.file;
      player.load();
      player.addEventListener(
        "loadeddata",
        () => {
          if (request === version && !reduceMotion.matches) tryPlay();
        },
        { once: true },
      );
      if (!reduceMotion.matches) tryPlay();
    });
  }
})();

(() => {
  const section = document.getElementById("cases");
  if (!section) return;

  const tasks = {
    "mug-microwave": {
      panel: "4c",
      label: "Mug to microwave",
      initial: "Two mugs sit beside the microwave.",
      phyagentos: "A red box marks the mug outside the microwave.",
      fastrsi: "A cyan box outlines the microwave goal.",
      caption:
        "In this example, FastRSI completes the mug placement and PhyAgentOS misses the goal. Cyan outlines the goal and red marks the failed placement.",
      referenceSuccess: false,
    },
    "book-caddy": {
      panel: "4a",
      label: "Book to caddy",
      initial: "The book stands on the table next to the caddy.",
      phyagentos: "A cyan box outlines the target compartment of the caddy.",
      fastrsi: "A cyan box outlines the target compartment of the caddy.",
      caption:
        "Both systems complete the book placement in this example. The cyan outline marks the target compartment.",
      referenceSuccess: true,
    },
    "pots-stove": {
      panel: "4b",
      label: "Two pots to stove",
      initial: "Two pots sit on the counter beside the stove.",
      phyagentos: "A cyan box outlines the target stove.",
      fastrsi: "A cyan box outlines the target stove.",
      caption:
        "Both systems complete the two-pot task in this example. The cyan outline marks the stove.",
      referenceSuccess: true,
    },
  };
  let taskKey = "mug-microwave";
  let phase = "terminal";
  const taskButtons = [...section.querySelectorAll("[data-case-task]")];
  const phaseButtons = [...section.querySelectorAll("[data-case-phase]")];
  const cards = [...section.querySelectorAll("[data-case-method]")];
  const source = section.querySelector("[data-case-source]");
  const caption = section.querySelector("[data-case-caption]");

  function render() {
    const task = tasks[taskKey];
    const initial = phase === "initial";
    for (const button of taskButtons)
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.caseTask === taskKey),
      );
    for (const button of phaseButtons)
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.casePhase === phase),
      );
    source.textContent = `Figure ${task.panel} · LIBERO-10`;
    caption.textContent = initial
      ? `${task.label}. ${task.initial}`
      : task.caption;
    for (const card of cards) {
      const method = card.dataset.caseMethod;
      const methodName = method === "fastrsi" ? "FastRSI" : "PhyAgentOS";
      const outcome = initial
        ? "Initial state"
        : method === "fastrsi" || task.referenceSuccess
          ? "Success"
          : "Failure";
      const image = card.querySelector("img");
      image.src = `assets/cases/${taskKey}-${method}-${phase}.webp`;
      image.alt = `${methodName} ${phase} observation. ${initial ? task.initial : task[method]}`;
      const label = card.querySelector("[data-case-state]");
      label.dataset.caseState = initial ? "initial" : outcome.toLowerCase();
      label.textContent = outcome;
    }
  }

  for (const button of taskButtons) {
    button.addEventListener("click", () => {
      taskKey = button.dataset.caseTask;
      render();
    });
  }
  for (const button of phaseButtons) {
    button.addEventListener("click", () => {
      phase = button.dataset.casePhase;
      render();
    });
  }
})();

// Native radio inputs handle selection and arrow keys even without JavaScript.
(() => {
  const explorer = document.querySelector("#results .frs-explorer");
  if (!explorer) return;
  const choices = Array.from(explorer.querySelectorAll(".frs-choice"));
  explorer.addEventListener("keydown", (event) => {
    if (!choices.includes(event.target)) return;
    if (event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const choice =
      event.key === "Home" ? choices[0] : choices[choices.length - 1];
    choice.click();
    choice.focus();
  });
})();

(() => {
  const states = [
    {
      chapter: "Supported",
      title: "The bowl is held.",
      copy: "Current evidence supports possession and the carry-to-place boundary. DVM can pass the fragments to MSD for reliability screening.",
      node: "Supported",
      possession: "Supported",
      boundary: "Supported",
    },
    {
      chapter: "Possession lost",
      title: "The bowl slips.",
      copy: "Possession is contradicted. DVM suspends carry and place while it retains the completed grasp and the binding to this bowl.",
      node: "Suspended",
      possession: "Contradicted",
      boundary: "Unknown",
    },
    {
      chapter: "New grasp",
      title: "The bowl is held again.",
      copy: "The gripper holds the bowl again. Boundary evidence is still missing, so carry and place wait for a fresh check.",
      node: "Recheck",
      possession: "Supported",
      boundary: "Unknown",
    },
    {
      chapter: "Rechecked",
      title: "The boundary check passes.",
      copy: "A fresh boundary check supports the carry-to-place transition. The fragments are eligible for MSD reliability screening again.",
      node: "Supported",
      possession: "Supported",
      boundary: "Supported",
    },
  ];
  for (const film of document.querySelectorAll("[data-dvm-film]")) {
    const item = (name) => film.querySelector("[data-dvm-" + name + "]");
    const steps = Array.from(film.querySelectorAll("[data-dvm-step]"));
    const play = item("play");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let index = 0;
    let wanted = !reduced.matches;
    let visible = false;
    let timer = null;

    function render(announce) {
      const state = states[index];
      const number = String(index + 1).padStart(2, "0");
      film.dataset.state = String(index);
      item("counter").textContent = number + " / 04";
      item("chapter").textContent = number + " / " + state.chapter;
      for (const key of ["title", "copy", "possession", "boundary"])
        item(key).textContent = state[key];
      for (const node of film.querySelectorAll("[data-dvm-node]"))
        node.textContent = state.node;
      item("graph-desc").textContent =
        "The completed grasp stays recorded. Carry and place: " +
        state.node.toLowerCase() +
        ".";
      for (const step of steps)
        step.setAttribute(
          "aria-pressed",
          String(Number(step.dataset.dvmStep) === index),
        );
      if (announce) item("status").textContent = state.title + " " + state.copy;
    }

    function syncPlayback() {
      window.clearTimeout(timer);
      const running = wanted && visible && !document.hidden;
      film.dataset.playing = String(running);
      play.setAttribute(
        "aria-label",
        running ? "Pause the state sequence" : "Play the state sequence",
      );
      if (running)
        timer = window.setTimeout(() => {
          index = (index + 1) % states.length;
          render(false);
          syncPlayback();
        }, 4500);
    }

    function select(step, focus) {
      wanted = false;
      index = Number(step.dataset.dvmStep);
      if (focus) step.focus();
      render(true);
      syncPlayback();
    }
    for (const [position, step] of steps.entries()) {
      step.addEventListener("click", () => select(step, false));
      step.addEventListener("keydown", (event) => {
        let next;
        if (event.key === "ArrowRight") next = (position + 1) % steps.length;
        if (event.key === "ArrowLeft")
          next = (position + steps.length - 1) % steps.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = steps.length - 1;
        if (next === undefined) return;
        event.preventDefault();
        select(steps[next], true);
      });
    }
    play.addEventListener("click", () => {
      wanted = film.dataset.playing !== "true";
      syncPlayback();
    });
    reduced.addEventListener("change", () => {
      if (reduced.matches) wanted = false;
      syncPlayback();
    });
    document.addEventListener("visibilitychange", syncPlayback);
    item("controls").hidden = false;
    render(false);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          visible = entries[0].isIntersecting;
          syncPlayback();
        },
        { threshold: 0.25 },
      ).observe(film);
    } else {
      visible = true;
      syncPlayback();
    }
  }
})();
