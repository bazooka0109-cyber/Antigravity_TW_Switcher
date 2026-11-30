(() => {
  "use strict";

  const dictSource = window.AGY_ZH_TW_DICT || { exact: {}, patterns: [] };

  // ── 狀態與查找表 ──
  let isEnabled = true;
  let isApplying = false;
  let exactMap = new Map();
  let lowerMap = new Map();
  let customRulesRaw = "";
  let translatedCount = 0;

  // 紀錄原始文字與屬性，關閉時可無損即時還原，不需重新整理頁面
  const originalTextNodes = new WeakMap();
  const translatedNodesSet = new Set();
  const originalAttrs = new WeakMap();
  const translatedAttrElems = new Set();

  // 嚴格免疫標籤：絕不修改其內部文字
  const IGNORED_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEXTAREA",
    "INPUT",
    "CODE",
    "PRE",
    "KBD",
    "SAMP",
    "VAR",
    "SVG",
    "MATH",
    "CANVAS",
    "IFRAME",
    "OBJECT",
    "EMBED",
    "AUDIO",
    "VIDEO"
  ]);

  // 嚴格免疫容器選擇器：程式碼編輯器、終端機、程式碼區塊、可編輯區
  const IGNORED_SELECTOR = [
    "[contenteditable]",
    "pre",
    "code",
    ".monaco-editor",
    ".cm-editor",
    ".xterm",
    ".ace_editor",
    ".hljs",
    ".shiki",
    "[data-code-block]",
    "[data-language]",
    "[data-no-translate]"
  ].join(",");

  const TRANSLATABLE_ATTRS = ["placeholder", "title", "aria-label"];
  const MAX_TEXT_LENGTH = 260;

  function normalizeKey(str) {
    return str
      .replace(/\u2026/g, "...")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\s+/g, " ")
      .trim();
  }

  // ── 建立字典查找表（內建 + 使用者自訂）──
  function rebuildDictionary() {
    exactMap = new Map();
    lowerMap = new Map();

    for (const [en, zh] of Object.entries(dictSource.exact)) {
      const norm = normalizeKey(en);
      exactMap.set(norm, zh);
      const lower = norm.toLowerCase();
      if (!lowerMap.has(lower)) {
        lowerMap.set(lower, zh);
      }
    }

    // 解析使用者自訂規則（每行格式：English = 繁體中文）
    if (customRulesRaw) {
      const lines = customRulesRaw.split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("//")) {
          continue;
        }
        const sepIdx = trimmed.indexOf("=");
        if (sepIdx <= 0) continue;
        const key = normalizeKey(trimmed.slice(0, sepIdx));
        const val = trimmed.slice(sepIdx + 1).trim();
        if (key && val) {
          exactMap.set(key, val);
          lowerMap.set(key.toLowerCase(), val);
        }
      }
    }
  }

  function lookupNormalized(norm) {
    let translated = exactMap.get(norm) || lowerMap.get(norm.toLowerCase());
    if (translated) return translated;

    // 處理結尾冒號（如 "Theme:" -> "佈景主題："）
    if (norm.endsWith(":")) {
      const base = norm.slice(0, -1).trim();
      const baseHit = exactMap.get(base) || lowerMap.get(base.toLowerCase());
      if (baseHit) return `${baseHit}：`;
    }

    // 處理結尾省略號差異（"Search..." vs "Search"）
    if (norm.endsWith("...")) {
      const base = norm.slice(0, -3).trim();
      const baseHit = exactMap.get(base) || lowerMap.get(base.toLowerCase());
      if (baseHit) return `${baseHit}...`;
    }

    // 處理句點有無差異
    if (norm.endsWith(".") && !norm.endsWith("...")) {
      const base = norm.slice(0, -1).trim();
      const baseHit = exactMap.get(base) || lowerMap.get(base.toLowerCase());
      if (baseHit) return baseHit.endsWith("。") ? baseHit : `${baseHit}。`;
    } else if (!norm.endsWith(".") && !norm.endsWith(":") && !norm.endsWith("?")) {
      const withDot = `${norm}.`;
      const dotHit = exactMap.get(withDot) || lowerMap.get(withDot.toLowerCase());
      if (dotHit) return dotHit.replace(/。$/, "");
    }

    // 動態規則比對
    for (const [regex, replacement] of dictSource.patterns) {
      if (regex.test(norm)) {
        return norm.replace(regex, replacement);
      }
    }

    return null;
  }

  function translateString(raw) {
    if (!raw || raw.length > MAX_TEXT_LENGTH) return null;

    const leadingMatch = raw.match(/^\s*/);
    const trailingMatch = raw.match(/\s*$/);
    const leading = leadingMatch ? leadingMatch[0] : "";
    const trailing = trailingMatch ? trailingMatch[0] : "";
    const core = raw.trim();

    if (!core || core.length > MAX_TEXT_LENGTH) return null;
    // 若已包含中文字元則跳過
    if (/[\u4e00-\u9fff]/.test(core)) return null;
    // 若不含英文字母（例如純數字、符號、時間）則跳過
    if (!/[A-Za-z]/.test(core)) return null;

    const norm = normalizeKey(core);
    const translated = lookupNormalized(norm);

    if (!translated || translated === core) return null;
    return `${leading}${translated}${trailing}`;
  }

  function isProtectedElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return true;
    if (IGNORED_TAGS.has(el.tagName)) return true;
    if (el.isContentEditable) return true;
    if (el.closest && el.closest(IGNORED_SELECTOR)) return true;
    return false;
  }

  function processTextNode(node) {
    if (!isEnabled || !node || node.nodeType !== Node.TEXT_NODE) return;
    const parent = node.parentElement;
    if (!parent || isProtectedElement(parent)) return;

    const current = node.nodeValue;
    if (!current || !current.trim()) return;

    const translated = translateString(current);
    if (!translated) return;

    if (!originalTextNodes.has(node)) {
      translatedNodesSet.add(node);
      translatedCount++;
    }
    originalTextNodes.set(node, current);
    if (node.nodeValue !== translated) {
      node.nodeValue = translated;
    }
  }

  function processElementAttrs(el) {
    if (!isEnabled || !el || el.nodeType !== Node.ELEMENT_NODE) return;
    if (el.tagName === "SCRIPT" || el.tagName === "STYLE") return;
    if (el.closest && el.closest(".monaco-editor, .cm-editor, .xterm")) return;

    for (const attr of TRANSLATABLE_ATTRS) {
      if (!el.hasAttribute(attr)) continue;
      const val = el.getAttribute(attr);
      if (!val) continue;
      const translated = translateString(val);
      if (!translated) continue;

      let record = originalAttrs.get(el);
      if (!record) {
        record = {};
        originalAttrs.set(el, record);
        translatedAttrElems.add(el);
      }
      if (!(attr in record)) {
        translatedCount++;
      }
      record[attr] = val;
      if (val !== translated) {
        el.setAttribute(attr, translated);
      }
    }
  }

  function walkAndTranslate(root) {
    if (!isEnabled || !root) return;

    const prevApplying = isApplying;
    isApplying = true;
    try {
      if (root.nodeType === Node.TEXT_NODE) {
        processTextNode(root);
        return;
      }

      if (root.nodeType === Node.ELEMENT_NODE) {
        processElementAttrs(root);
        if (isProtectedElement(root)) return;
        if (root.shadowRoot) {
          walkAndTranslate(root.shadowRoot);
        }
      }

      const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
        {
          acceptNode(node) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (IGNORED_TAGS.has(node.tagName)) {
                if (node.tagName === "INPUT" || node.tagName === "TEXTAREA") {
                  processElementAttrs(node);
                }
                return NodeFilter.FILTER_REJECT;
              }
              if (node.isContentEditable) {
                processElementAttrs(node);
                return NodeFilter.FILTER_REJECT;
              }
              if (node.matches && node.matches(IGNORED_SELECTOR)) {
                return NodeFilter.FILTER_REJECT;
              }
              return NodeFilter.FILTER_ACCEPT;
            }
            return NodeFilter.FILTER_ACCEPT;
          }
        }
      );

      let currentNode = walker.nextNode();
      while (currentNode) {
        if (currentNode.nodeType === Node.TEXT_NODE) {
          processTextNode(currentNode);
        } else if (currentNode.nodeType === Node.ELEMENT_NODE) {
          processElementAttrs(currentNode);
          if (currentNode.shadowRoot) {
            walkAndTranslate(currentNode.shadowRoot);
          }
        }
        currentNode = walker.nextNode();
      }
    } finally {
      isApplying = prevApplying;
    }
  }

  function restoreAll() {
    isApplying = true;
    try {
      for (const node of translatedNodesSet) {
        if (node.isConnected && originalTextNodes.has(node)) {
          node.nodeValue = originalTextNodes.get(node);
        }
        originalTextNodes.delete(node);
      }
      translatedNodesSet.clear();

      for (const el of translatedAttrElems) {
        const record = originalAttrs.get(el);
        if (el.isConnected && record) {
          for (const [attr, origVal] of Object.entries(record)) {
            el.setAttribute(attr, origVal);
          }
        }
        originalAttrs.delete(el);
      }
      translatedAttrElems.clear();
      translatedCount = 0;
    } finally {
      isApplying = false;
    }
  }

  // ── 掃描本頁目前尚未翻譯的英文 UI 文字（供使用者快速補充詞典或回報）──
  function collectUntranslatedStrings() {
    const found = new Set();
    if (!document.body) return [];

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (IGNORED_TAGS.has(node.tagName)) return NodeFilter.FILTER_REJECT;
            if (node.isContentEditable) return NodeFilter.FILTER_REJECT;
            if (node.matches && node.matches(IGNORED_SELECTOR)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    let currentNode = walker.nextNode();
    while (currentNode) {
      if (currentNode.nodeType === Node.TEXT_NODE) {
        const parent = currentNode.parentElement;
        if (parent && parent.offsetParent !== null) {
          const text = normalizeKey(currentNode.nodeValue || "");
          if (
            text.length >= 2 &&
            text.length <= 180 &&
            /[A-Za-z]{2,}/.test(text) &&
            !/[\u4e00-\u9fff]/.test(text) &&
            !/^https?:\/\//i.test(text) &&
            !/^[a-z0-9._%+-]+@[a-z0-9.-]+$/i.test(text)
          ) {
            found.add(text);
          }
        }
      }
      currentNode = walker.nextNode();
    }
    return Array.from(found).slice(0, 120);
  }

  // ── 高效微批次 MutationObserver ──
  const pendingNodes = new Set();
  let rafScheduled = false;

  function scheduleNode(node) {
    if (!isEnabled || !node) return;
    pendingNodes.add(node);
    if (!rafScheduled) {
      rafScheduled = true;
      requestAnimationFrame(() => {
        rafScheduled = false;
        const batch = Array.from(pendingNodes);
        pendingNodes.clear();
        for (const n of batch) {
          if (n.isConnected) {
            walkAndTranslate(n);
          }
        }
      });
    }
  }

  const observer = new MutationObserver((mutations) => {
    if (!isEnabled || isApplying) return;

    for (const mutation of mutations) {
      if (mutation.type === "characterData") {
        scheduleNode(mutation.target);
      } else if (mutation.type === "childList") {
        for (const added of mutation.addedNodes) {
          scheduleNode(added);
        }
      } else if (mutation.type === "attributes") {
        if (TRANSLATABLE_ATTRS.includes(mutation.attributeName)) {
          isApplying = true;
          try {
            processElementAttrs(mutation.target);
          } finally {
            isApplying = false;
          }
        }
      }
    }
  });

  function startObserver() {
    if (!document.body) return;
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: TRANSLATABLE_ATTRS
    });
  }

  function applySettings(enabled, customRules) {
    const nextEnabled = enabled !== false;
    const nextRules = typeof customRules === "string" ? customRules : "";
    const rulesChanged = nextRules !== customRulesRaw;

    customRulesRaw = nextRules;
    rebuildDictionary();

    if (!nextEnabled) {
      isEnabled = false;
      restoreAll();
      return;
    }

    if (rulesChanged && isEnabled) {
      restoreAll();
    }

    isEnabled = true;
    if (document.body) {
      walkAndTranslate(document.body);
    }
  }

  // ── 監聽設定變更與 Popup 查詢 ──
  if (typeof chrome !== "undefined" && chrome.storage) {
    chrome.storage.local.get({ enabled: true, customRules: "" }, (data) => {
      applySettings(data.enabled, data.customRules);
      startObserver();
    });

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;
      chrome.storage.local.get({ enabled: true, customRules: "" }, (data) => {
        applySettings(data.enabled, data.customRules);
      });
    });
  } else {
    rebuildDictionary();
    walkAndTranslate(document.body);
    startObserver();
  }

  if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg) return;
      if (msg.type === "GET_STATS") {
        sendResponse({
          enabled: isEnabled,
          translatedCount,
          dictSize: exactMap.size
        });
      } else if (msg.type === "SCAN_UNTRANSLATED") {
        sendResponse({
          items: collectUntranslatedStrings()
        });
      }
    });
  }
})();
