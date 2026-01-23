const btn = document.getElementById("openOptions");

btn?.addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});
