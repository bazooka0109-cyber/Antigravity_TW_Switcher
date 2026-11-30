[README.md](https://github.com/user-attachments/files/35596405/README.md)
# Antigravity 網頁版繁體中文化（輕量 Chrome 擴充功能）

一個零依賴、純本機執行的 Manifest V3 Chrome / Edge 擴充功能，將 Google Antigravity 網頁版介面即時轉換為繁體中文（台灣用語）。

## 特色

- **非破壞性翻譯**：僅修改文字節點與 `placeholder` / `title` / `aria-label`，不破壞 React 元件結構。
- **程式碼與輸入區保護**：自動跳過 `<pre>`、`<code>`、`[contenteditable]`、Monaco 編輯器與終端機區域，避免誤譯程式碼或變數。
- **一鍵即時切換**：點擊擴充功能圖示可隨時開啟或關閉，關閉時立即無損還原英文原文，不需重新整理頁面。
- **自訂補充詞典**：若介面更新出現新字詞，可直接在彈出視窗以 `英文 = 中文` 格式即時擴充。
- **純本機零回傳**：僅使用 `storage` 與 `activeTab` 權限，不連線至任何外部伺服器。

## 安裝方式（Chrome / Edge / Brave）

1. 將整個 `antigravity-web-zh-tw` 資料夾下載或解壓縮到您的電腦（建議放在不會隨意刪除的位置）。
2. 在瀏覽器網址列輸入 `chrome://extensions/`（Edge 請輸入 `edge://extensions/`）。
3. 開啟右上角的 **「開發人員模式（Developer mode）」**。
4. 點擊左上角的 **「載入未封裝項目（Load unpacked）」**。
5. 選取 `antigravity-web-zh-tw` 資料夾即可完成安裝。
6. 重新整理 Antigravity 網頁即可生效！

## 若您的 Antigravity 網址不在預設清單中

請打開 `manifest.json`，在 `content_scripts[0].matches` 中新增對應網域，並至 `chrome://extensions/` 點擊重新載入圖示即可。
