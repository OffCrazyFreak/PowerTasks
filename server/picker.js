// The footer's language list, shared by every page.
export function setUpLanguagePicker() {
  const picker = document.querySelector(".language");

  if (!picker) return;
  let isTyping = false;
  const go = () => { if (!picker.selectedOptions[0].defaultSelected) location.href = picker.value; };

  // Some systems change a closed list on every arrow key, so a keyboard choice waits for Enter or leaving it.
  picker.addEventListener("keydown", ({ key }) => { isTyping = key !== "Enter"; if (!isTyping) go(); });
  picker.addEventListener("pointerdown", () => { isTyping = false; });
  picker.addEventListener("change", () => { if (!isTyping) go(); });
  picker.addEventListener("blur", go);
  // A page restored by Back would still show the language that was picked.
  window.addEventListener("pageshow", () => { for (const option of picker.options) option.selected = option.defaultSelected; });
}
