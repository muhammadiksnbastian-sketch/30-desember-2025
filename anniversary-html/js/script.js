/* ==========================================================================
   Interactive 1st Anniversary Flow Controller (Pages 1 - 14)
   Clean vanilla ES6 with persistent continuous background audio.
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. DOM REFERENCES & CONSTANTS
     ------------------------------------------------------------------------ */
  const ACCEPTED_DATES = ["30 desember 2025", "30 desemberr 2025"];
  const REQUIRED_NAME = "muhammad iksan bastian";
  const LOADING_DURATION_MS = 10000; // 10 detik (Page 4)
  const SUCCESS_DURATION_MS = 3000;  // 3 detik (Page 5)

  const screens = Array.from(document.querySelectorAll(".screen"));
  const pageGoogle = document.getElementById("page-1");
  const googleSearchForm = document.getElementById("googleSearchForm");
  const googleSearchBox = document.getElementById("googleSearchBox");
  const googleSearchInput = document.getElementById("googleSearchInput");
  const googleSuggestions = document.getElementById("googleSuggestions");

  const nameVerifyForm = document.getElementById("nameVerifyForm");
  const nameVerifyInput = document.getElementById("nameVerifyInput");

  const calendarDays = document.querySelectorAll(".cal-day");

  const bgMusic = document.getElementById("bgMusic");
  const audioToggle = document.getElementById("audioToggle");

  let currentPage = 1;
  let loadingTimer = null;
  let successTimer = null;
  let userPausedMusic = false;

  /* ------------------------------------------------------------------------
     2. HELPER UTILITIES
     ------------------------------------------------------------------------ */
  function normalizeText(value) {
    return value.trim().toLowerCase().replace(/\s+/g, " ");
  }

  function triggerShake(el) {
    if (!el) return;
    el.classList.remove("is-shaking");
    // Force reflow so animation restarts reliably on repeated attempts
    void el.offsetWidth;
    el.classList.add("is-shaking");
    el.addEventListener(
      "animationend",
      () => el.classList.remove("is-shaking"),
      { once: true }
    );
  }

  function clearFlowTimers() {
    if (loadingTimer) {
      clearTimeout(loadingTimer);
      loadingTimer = null;
    }
    if (successTimer) {
      clearTimeout(successTimer);
      successTimer = null;
    }
  }

  /* ------------------------------------------------------------------------
     3. SCREEN NAVIGATION (Pages 1 -> 14)
     ------------------------------------------------------------------------ */
  function goToPage(pageNumber) {
    clearFlowTimers();
    currentPage = pageNumber;

    // Pages 1 & 2 share the Google screen container
    const targetId = pageNumber === 2 ? "page-1" : `page-${pageNumber}`;
    screens.forEach((screen) => {
      screen.classList.toggle("is-active", screen.id === targetId);
    });

    if (pageNumber === 1) {
      pageGoogle.classList.remove("is-dropdown-open");
    } else if (pageNumber === 2) {
      pageGoogle.classList.add("is-dropdown-open");
    } else if (pageNumber === 3) {
      setTimeout(() => nameVerifyInput.focus(), 120);
    } else if (pageNumber === 4) {
      // Loading screen lasts exactly 10 seconds, then shows Success (Page 5)
      loadingTimer = setTimeout(() => {
        goToPage(5);
      }, LOADING_DURATION_MS);
    } else if (pageNumber === 5) {
      // Success screen lasts exactly 3 seconds, then moves to Calendar (Page 6)
      successTimer = setTimeout(() => {
        goToPage(6);
      }, SUCCESS_DURATION_MS);
    }
  }

  // Generic declarative navigation buttons (data-go="N")
  document.querySelectorAll("[data-go]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = Number(btn.getAttribute("data-go"));
      if (Number.isInteger(target) && target >= 1 && target <= 14) {
        goToPage(target);
      }
    });
  });

  /* ------------------------------------------------------------------------
     4. PERSISTENT BACKGROUND AUDIO (runs continuously while page is open)
     ------------------------------------------------------------------------ */
  function updateAudioUI(isPlaying) {
    audioToggle.classList.toggle("is-paused", !isPlaying);
    audioToggle.setAttribute(
      "aria-pressed",
      isPlaying ? "true" : "false"
    );
  }

  function tryStartMusic() {
    if (!bgMusic || userPausedMusic) return;
    bgMusic.volume = 0.75;
    bgMusic.loop = true;
    const playPromise = bgMusic.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          updateAudioUI(true);
          removeUnlockListeners();
        })
        .catch(() => {
          updateAudioUI(false);
        });
    }
  }

  function handleFirstInteraction() {
    if (!userPausedMusic && bgMusic.paused) {
      tryStartMusic();
    }
  }

  const unlockEvents = ["pointerdown", "click", "keydown", "touchstart"];
  function removeUnlockListeners() {
    unlockEvents.forEach((evt) => {
      document.removeEventListener(evt, handleFirstInteraction, true);
    });
  }

  unlockEvents.forEach((evt) => {
    document.addEventListener(evt, handleFirstInteraction, {
      capture: true,
      passive: true,
    });
  });

  audioToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    if (bgMusic.paused) {
      userPausedMusic = false;
      tryStartMusic();
    } else {
      userPausedMusic = true;
      bgMusic.pause();
      updateAudioUI(false);
    }
  });

  bgMusic.addEventListener("play", () => updateAudioUI(true));
  bgMusic.addEventListener("pause", () => updateAudioUI(false));
  bgMusic.addEventListener("ended", () => {
    bgMusic.currentTime = 0;
    tryStartMusic();
  });

  // Attempt autoplay immediately on load
  tryStartMusic();

  /* ------------------------------------------------------------------------
     5. PAGE 1 & PAGE 2: GOOGLE SEARCH INTERACTION
     ------------------------------------------------------------------------ */
  function openDropdown() {
    if (currentPage === 1) {
      currentPage = 2;
      pageGoogle.classList.add("is-dropdown-open");
    }
  }

  function validateSearchQuery(rawQuery) {
    const query = normalizeText(rawQuery);
    if (ACCEPTED_DATES.includes(query)) {
      goToPage(3);
    } else {
      triggerShake(googleSearchBox);
    }
  }

  googleSearchInput.addEventListener("focus", openDropdown);
  googleSearchInput.addEventListener("input", openDropdown);

  // Close dropdown only if clicking outside search wrapper while input is empty
  document.addEventListener("click", (e) => {
    if (
      currentPage === 2 &&
      !googleSearchForm.contains(e.target) &&
      googleSearchInput.value.trim() === ""
    ) {
      currentPage = 1;
      pageGoogle.classList.remove("is-dropdown-open");
    }
  });

  googleSearchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    validateSearchQuery(googleSearchInput.value);
  });

  googleSuggestions.addEventListener("click", (e) => {
    const item = e.target.closest("li[data-query]");
    if (!item) return;
    const selected = item.getAttribute("data-query");
    googleSearchInput.value = selected;
    validateSearchQuery(selected);
  });

  /* ------------------------------------------------------------------------
     6. PAGE 3: FULL NAME VERIFICATION ("Muhammad Iksan Bastian")
     ------------------------------------------------------------------------ */
  nameVerifyForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const entered = normalizeText(nameVerifyInput.value);
    if (entered === REQUIRED_NAME) {
      nameVerifyForm.classList.remove("is-error");
      goToPage(4);
    } else {
      nameVerifyForm.classList.add("is-error");
      triggerShake(nameVerifyForm);
      nameVerifyInput.focus();
    }
  });

  nameVerifyInput.addEventListener("input", () => {
    nameVerifyForm.classList.remove("is-error");
  });

  /* ------------------------------------------------------------------------
     7. PAGE 6: CALENDAR (only "30" advances to Page 7)
     ------------------------------------------------------------------------ */
  calendarDays.forEach((btn) => {
    btn.addEventListener("click", () => {
      const day = Number(btn.getAttribute("data-day"));
      if (day === 30) {
        goToPage(7);
      } else {
        triggerShake(btn);
      }
    });
  });

  /* ------------------------------------------------------------------------
     8. OPTIONAL SAFETY: INITIALIZE AT PAGE 1
     ------------------------------------------------------------------------ */
  goToPage(1);
})();
