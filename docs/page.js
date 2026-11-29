(() => {
  const figure = document.querySelector("#contact");
  const photo = figure.querySelector("#contact-image");
  const note = figure.querySelector("#contact-note");
  const states = {
    supported: [
      "Bowl held",
      "Schematic of a gripper securely holding a metal bowl.",
    ],
    invalidated: [
      "Possession lost",
      "Schematic of a metal bowl slipping from the gripper.",
    ],
    rechecked: [
      "Grasp rechecked",
      "Schematic of the gripper holding the bowl again after a fresh check.",
    ],
  };
  const buttons = figure.querySelectorAll("[data-contact]");
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const state = button.dataset.contact;
      photo.alt = states[state][1];
      photo.src = "assets/" + state + ".webp";
      note.textContent = states[state][0];
      figure.dataset.state = state;
      for (const control of buttons)
        control.setAttribute("aria-pressed", String(control === button));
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
