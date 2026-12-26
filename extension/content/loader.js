// The manifest and an installation can both start this loader in the same document.
async function attachPowerTasks() {
  if (location.origin !== "https://calendar.google.com" || globalThis.powerTasksLoading) return;
  globalThis.powerTasksLoading = true;

  try {
    document.dispatchEvent(new Event("powertasks-attach"));
    const previous = document.getElementById("powertasks-page");

    // Older versions poll for removal. Only the old script knows the original event positions.
    if (previous) {
      await new Promise((resolve) => {
        const colours = document.getElementById("powertasks-colours");
        let timer;

        // Give the old two-second cleanup poll a chance to run outside background throttling.
        function waitWhileVisible() {
          clearTimeout(timer);
          if (document.visibilityState === "visible") timer = setTimeout(recover, 6000);
        }

        // A 0.10.0 update during the first read can strand styles, even after a data push.
        function recover() {
          if (!chrome.runtime?.id || !previous.isConnected || document.visibilityState !== "visible") return;
          if (previous.tagName !== "STYLE" || colours?.tagName !== "STYLE") return;
          if (document.querySelector("[data-powertasks-moved]")) return;
          colours.remove();
          previous.remove();
        }

        const observer = new MutationObserver(() => {
          if (previous.isConnected) return;
          clearTimeout(timer);
          document.removeEventListener("visibilitychange", waitWhileVisible);
          observer.disconnect();
          resolve();
        });

        observer.observe(previous.parentNode, { childList: true });
        document.addEventListener("visibilitychange", waitWhileVisible);
        waitWhileVisible();
      });
    }
    if (chrome.runtime?.id) await import(chrome.runtime.getURL("content/main.js"));
  } catch (error) {
    globalThis.powerTasksLoading = false;
    if (chrome.runtime?.id) throw error;
  }
}

void attachPowerTasks();
