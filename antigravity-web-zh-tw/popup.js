(() => {
  "use strict";

  const enableToggle = document.getElementById("enableToggle");
  const statusBadge = document.getElementById("statusBadge");
  const translatedCountEl = document.getElementById("translatedCount");
  const dictSizeEl = document.getElementById("dictSize");
  const customRulesEl = document.getElementById("customRules");
  const saveBtn = document.getElementById("saveBtn");
  const saveMsg = document.getElementById("saveMsg");

  const builtInCount = window.AGY_ZH_TW_DICT
    ? Object.keys(window.AGY_ZH_TW_DICT.exact).length
    : 0;
  dictSizeEl.textContent = String(builtInCount);

  function renderBadge(enabled) {
    statusBadge.textContent = enabled ? "已啟用" : "已停用";
    statusBadge.className = enabled ? "badge badge-on" : "badge badge-off";
  }

  function refreshActiveTabStats() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || typeof tab.id !== "number") {
        translatedCountEl.textContent = "—";
        return;
      }

      chrome.tabs.sendMessage(tab.id, { type: "GET_STATS" }, (res) => {
        if (chrome.runtime.lastError || !res) {
          translatedCountEl.textContent = "非目標頁";
          return;
        }
        translatedCountEl.textContent = String(res.translatedCount);
        if (typeof res.dictSize === "number") {
          dictSizeEl.textContent = String(res.dictSize);
        }
      });
    });
  }

  // 初始化狀態
  chrome.storage.local.get({ enabled: true, customRules: "" }, (data) => {
    enableToggle.checked = data.enabled !== false;
    customRulesEl.value = data.customRules || "";
    renderBadge(enableToggle.checked);
    refreshActiveTabStats();
  });

  // 即時開關
  enableToggle.addEventListener("change", () => {
    const enabled = enableToggle.checked;
    renderBadge(enabled);
    chrome.storage.local.set({ enabled }, () => {
      setTimeout(refreshActiveTabStats, 120);
    });
  });

  // 儲存自訂規則
  const scanBtn = document.getElementById("scanBtn");
  let msgTimer = null;

  function showMessage(text) {
    saveMsg.textContent = text;
    if (msgTimer) clearTimeout(msgTimer);
    msgTimer = setTimeout(() => {
      saveMsg.textContent = "";
    }, 2600);
  }

  saveBtn.addEventListener("click", () => {
    const customRules = customRulesEl.value;
    chrome.storage.local.set({ customRules }, () => {
      showMessage("已儲存並即時套用！");
      setTimeout(refreshActiveTabStats, 150);
    });
  });

  if (scanBtn) {
    scanBtn.addEventListener("click", () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = tabs && tabs[0];
        if (!tab || typeof tab.id !== "number") {
          showMessage("找不到目前分頁");
          return;
        }
        chrome.tabs.sendMessage(tab.id, { type: "SCAN_UNTRANSLATED" }, (res) => {
          if (chrome.runtime.lastError || !res) {
            showMessage("請先開啟 Antigravity 網頁分頁");
            return;
          }
          const items = res.items || [];
          if (items.length === 0) {
            showMessage("本頁沒有偵測到未翻譯的英文介面文字！");
            return;
          }
          const text = items.join("\n");
          navigator.clipboard
            .writeText(text)
            .then(() => {
              showMessage(`已複製 ${items.length} 條未翻譯文字到剪貼簿！`);
            })
            .catch(() => {
              showMessage(`偵測到 ${items.length} 條，但剪貼簿寫入失敗`);
            });
        });
      });
    });
  }
})();
