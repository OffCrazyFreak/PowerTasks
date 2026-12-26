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
        const observer = new MutationObserver(() => {
          if (previous.isConnected) return;
          observer.disconnect();
          resolve();
        });

        observer.observe(previous.parentNode, { childList: true });
      });
    }
    if (chrome.runtime?.id) await import(chrome.runtime.getURL("content/main.js"));
  } catch (error) {
    globalThis.powerTasksLoading = false;
    if (chrome.runtime?.id) throw error;
  }
}

void attachPowerTasks();
