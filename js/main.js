/* ==========================================================================
   SudoPix – Shared UI Utilities (Modals, Robot Mascot States & Session Storage)
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "sudopix_result_payload";
  let activeModal = null;
  let lastFocusedTrigger = null;

  /**
   * Returns all keyboard-focusable elements inside a container.
   */
  function getFocusableElements(container) {
    return Array.prototype.slice.call(
      container.querySelectorAll(
        'a[href], button:not([disabled]), textarea, input:not([disabled]), select, [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  /**
   * Opens an accessible modal dialog by ID.
   */
  function openModal(modalId, triggerEl) {
    const modal = document.getElementById(modalId);
    if (!modal) {
      return;
    }

    if (activeModal) {
      closeModal(activeModal, false);
    }

    lastFocusedTrigger = triggerEl || document.activeElement;
    activeModal = modal;
    modal.hidden = false;
    document.body.style.overflow = "hidden";

    const focusables = getFocusableElements(modal);
    const closeBtn = modal.querySelector("[data-close-modal]");
    if (closeBtn) {
      closeBtn.focus();
    } else if (focusables.length > 0) {
      focusables[0].focus();
    }
  }

  /**
   * Closes the specified (or currently active) modal dialog.
   */
  function closeModal(modal, restoreFocus) {
    const target = modal || activeModal;
    if (!target) {
      return;
    }

    target.hidden = true;
    document.body.style.overflow = "";

    if (activeModal === target) {
      activeModal = null;
    }

    if (restoreFocus !== false && lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function") {
      lastFocusedTrigger.focus();
      lastFocusedTrigger = null;
    }
  }

  /**
   * Wires up all modal open/close buttons, backdrop clicks, Escape key, and focus trap.
   */
  function initModals() {
    document.addEventListener("click", function (event) {
      const openBtn = event.target.closest("[data-open-modal]");
      if (openBtn) {
        event.preventDefault();
        openModal(openBtn.getAttribute("data-open-modal"), openBtn);
        return;
      }

      const closeBtn = event.target.closest("[data-close-modal]");
      if (closeBtn && activeModal) {
        event.preventDefault();
        closeModal(activeModal, true);
        return;
      }

      if (activeModal && event.target === activeModal) {
        closeModal(activeModal, true);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (!activeModal) {
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        closeModal(activeModal, true);
        return;
      }

      if (event.key === "Tab") {
        const focusables = getFocusableElements(activeModal);
        if (focusables.length === 0) {
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  /**
   * Updates the robot mascot's mood expression and speech bubble message.
   * @param {"idle"|"drag"|"ready"|"scanning"|"success"|"error"} mood
   * @param {string} title
   * @param {string} [subtitle]
   */
  function setRobotState(mood, title, subtitle) {
    const robotStage = document.getElementById("robot-stage");
    const bubble = document.getElementById("speech-bubble");
    const titleEl = document.getElementById("speech-title");
    const subtitleEl = document.getElementById("speech-subtitle");

    if (robotStage && mood) {
      robotStage.setAttribute("data-mood", mood);
    }

    if (titleEl && typeof title === "string") {
      titleEl.textContent = title;
    }

    if (subtitleEl) {
      if (typeof subtitle === "string" && subtitle.length > 0) {
        subtitleEl.textContent = subtitle;
        subtitleEl.hidden = false;
      } else {
        subtitleEl.textContent = "";
        subtitleEl.hidden = true;
      }
    }

    if (bubble) {
      bubble.classList.remove("is-popping");
      // Force reflow so the pop animation replays cleanly on message changes.
      void bubble.offsetWidth;
      bubble.classList.add("is-popping");
    }
  }

  /**
   * Safely saves result data to sessionStorage.
   * If image preview exceeds quota, retries saving without the image preview.
   * @param {object} payload
   * @returns {{ saved: boolean, imageOmitted: boolean }}
   */
  function saveResultData(payload) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return { saved: true, imageOmitted: false };
    } catch (_quotaErr) {
      try {
        const lightweightPayload = Object.assign({}, payload, {
          imageDataUrl: null,
          imageOmitted: true
        });
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(lightweightPayload));
        return { saved: true, imageOmitted: true };
      } catch (_fatalErr) {
        return { saved: false, imageOmitted: true };
      }
    }
  }

  /**
   * Safely loads and parses result data from sessionStorage.
   */
  function loadResultData() {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      return JSON.parse(raw);
    } catch (_err) {
      return null;
    }
  }

  /**
   * Clears stored Sudoku result data from sessionStorage.
   */
  function clearResultData() {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch (_err) {
      // Ignore storage access errors in restricted browsing contexts.
    }
  }

  /**
   * Formats file sizes into friendly KB / MB labels.
   */
  function formatFileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) {
      return "0 KB";
    }
    if (bytes < 1024) {
      return bytes + " B";
    }
    if (bytes < 1024 * 1024) {
      return (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0) + " KB";
    }
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  const CHEER_LINES = [
    { title: "Yay! High five, friend! ✋", sub: "You're going to be a Sudoku superstar!" },
    { title: "Beep boop! Thumbs up! 👍", sub: "Ready whenever you want to solve a puzzle." },
    { title: "Woohoo! Let's crack numbers! ✨", sub: "Every great solver starts with one square." },
    { title: "Hehe, that tickles! 😄", sub: "Tap Choose Image or snap a puzzle photo!" }
  ];
  let cheerIndex = 0;
  let cheerTimer = null;

  /**
   * Makes Sudo jump, burst colorful sparkles, and say cheerful lines when clicked/tapped.
   */
  function initInteractiveRobot() {
    const robotStage = document.getElementById("robot-stage");
    if (!robotStage) {
      return;
    }

    robotStage.addEventListener("click", function () {
      const currentMood = robotStage.getAttribute("data-mood");
      if (currentMood === "scanning") {
        return;
      }

      robotStage.classList.remove("is-cheering");
      // Force reflow so rapid playful taps replay the jump & sparkle burst cleanly.
      void robotStage.offsetWidth;
      robotStage.classList.add("is-cheering");

      const cheer = CHEER_LINES[cheerIndex % CHEER_LINES.length];
      cheerIndex += 1;

      const previousMood = currentMood || "idle";
      setRobotState(previousMood === "success" ? "success" : "ready", cheer.title, cheer.sub);

      if (cheerTimer) {
        window.clearTimeout(cheerTimer);
      }
      cheerTimer = window.setTimeout(function () {
        robotStage.classList.remove("is-cheering");
        if (robotStage.getAttribute("data-mood") !== "scanning") {
          robotStage.setAttribute("data-mood", previousMood);
        }
      }, 820);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initModals();
    initInteractiveRobot();
  });

  window.SudoPixUI = {
    openModal: openModal,
    closeModal: closeModal,
    setRobotState: setRobotState,
    saveResultData: saveResultData,
    loadResultData: loadResultData,
    clearResultData: clearResultData,
    formatFileSize: formatFileSize
  };
})();

