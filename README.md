[README.md](https://github.com/user-attachments/files/35596405/README.md)
# Antigravity 網頁版繁體中文化（輕量 Chrome 擴充功能）

一個純本機執行的 Manifest V3 Chrome / Edge 擴充功能，將 Google Antigravity 網頁版介面即時轉換為繁體中文（台灣用語）。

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

## 使用方式
安裝後，專案會顯示在搜尋欄旁邊，在antigravity環境下點選(啟用繁體中文介面)，網頁會即時翻譯。
若因antigravity更新，導致出現新的未翻譯字詞，可以停在未翻譯的介面，點選"掃描未翻譯文字">"儲存並套用"，重新開啟antigravity後就可以取得新的翻譯。
此功能在擴充工具重新安裝後，字詞資料庫會消失，需要重新操作，未來會考慮定期更新...(如果有時間的話..)


# Antigravity Web Traditional Chinese Localization (Lightweight Chrome Extension)
A purely local Manifest V3 Chrome / Edge extension that translates the Google Antigravity web interface into Traditional Chinese (Taiwan usage) in real time.

## Features
- **Non-destructive Translation**: Modifies only text nodes and `placeholder` / `title` / `aria-label` attributes without breaking the React component structure.
- **Code & Input Area Protection**: Automatically skips `<pre>`, `<code>`, `[contenteditable]`, Monaco Editor, and terminal areas to prevent accidental translation of code or variables.
- **One-Click Live Toggle**: Click the extension icon to enable or disable translation at any time. Disabling it immediately restores the original English text losslessly without refreshing the page.
- **Custom Supplementary Dictionary**: If new terms appear after an interface update, you can add them on the fly in the popup window using the `English = Chinese` format.
- **100% Local, Zero Telemetry**: Requires only `storage` and `activeTab` permissions and never connects to any external servers.

## Installation (Chrome / Edge / Brave)
1. Download or extract the entire `antigravity-web-zh-tw` folder to your computer (it is recommended to place it in a location you won't accidentally delete).
2. Enter `chrome://extensions/` in your browser's address bar (for Edge, enter `edge://extensions/`).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** in the top-left corner.
5. Select the `antigravity-web-zh-tw` folder to complete the installation.
6. Refresh the Antigravity webpage for the changes to take effect!

## If Your Antigravity URL Is Not in the Default List
Open `manifest.json`, add the corresponding domain to `content_scripts[0].matches`, and click the reload icon on `chrome://extensions/`.

## Usage
After installation, the extension icon will appear next to the address bar. While in the Antigravity environment, click **Enable Traditional Chinese Interface** (啟用繁體中文介面) to translate the page in real time.
If an Antigravity update introduces new untranslated terms, stay on the untranslated screen, click **"Scan Untranslated Text"** (掃描未翻譯文字) → **"Save and Apply"** (儲存並套用), and reopen Antigravity to get the updated translations.

> [!NOTE]
> Reinstalling the extension will clear the custom dictionary database, so you will need to repeat this process. Regular updates may be considered in the future... (if I have time...)
