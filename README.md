# 小小學習樂園（Kids Play Hub）

專為 **4 至 6 歲學前幼兒** 設計的單一離線雙語學習 PWA 遊戲大廳，自動整合以下兩個開源兒童教育 PWA 倉庫：

1. **[注音符號小樂園（`zhuyin-play`）](https://github.com/jonas2k614/zhuyin-play)** — 台灣教育部標準 37 注音單音、探索字卡、聽音找泡泡、聲調溜滑梯。
2. **[TinyTalk 兒童英語（`tinytalk-pwa`）](https://github.com/jonas2k614/tinytalk-pwa)** — 學前英語單字與可愛插圖互動聽音遊戲。

## 線上開啟 / 安裝至手機桌面

部署於 GitHub Pages：`https://jonas2k614.github.io/kids-play-hub/`

## 特色設計

- **單一 App 離線整合**：在 Android Chrome「加入主畫面」只需安裝這一個 App，即可離線無縫切換注音與英語兩款遊戲，不跳出瀏覽器網址列。
- **溫暖親子樂園介面**：大圓角高對比卡片、即時顯示注音累積星星數、支援直向與橫向自適應。
- **防誤觸返回大廳**：遊戲中左側提供低調懸浮「🎪 大廳」標籤（需 3 秒內連按兩次才返回，避免幼兒誤觸），並支援 Android 系統返回鍵。
- **零重複維護・自動同步**：兩個子遊戲維持各自獨立倉庫開發；本倉庫的 GitHub Actions 會在每次推送、每日排程或手動點擊 **Run workflow** 時，自動拉取兩邊最新 `main` 合併測試並部署。

## 測試

```bash
node --test tests/hub.test.mjs
```
