# 小小學習樂園（Kids Play Hub）

專為 **4 至 6 歲學前幼兒** 設計的單一倉庫（Monorepo）離線雙語學習 PWA，內建兩款完整兒童教育遊戲：

1. **注音符號小樂園（`games/zhuyin-play/`）** — 台灣教育部標準 37 注音單音（CC BY 4.0）、164 個台灣女聲例詞與聲調音檔（共 201 個離線 MP3，含 148 個生活例詞）、探索字卡、聽音找泡泡、聲調溜滑梯。
2. **TinyTalk 兒童英語（`games/tinytalk-pwa/`）** — 14 大生活主題、120 個學前英語單字與手繪可愛風 SVG 插圖（涵蓋 A–Z 全 26 字母自然發音與數字 1–10）互動聽音遊戲。

## 線上開啟 / 安裝至 Android 桌面

部署於 GitHub Pages：`https://jonas2k614.github.io/kids-play-hub/`

## 專案結構

```text
kids-play-hub/
├── index.html          # 遊戲大廳與全螢幕遊戲容器
├── style.css           # 溫暖親子樂園風格（直橫自適應）
├── app.js              # 大廳切換、防誤觸雙按返回與 Android 返回鍵支援
├── manifest.json       # 單一 PWA 設定
├── sw.js               # 統一離線快取（大廳＋兩款遊戲）
├── assets/icons/       # 雙語泡泡 App 圖示（192px / 512px）
├── games/
│   ├── zhuyin-play/    # 注音符號小樂園完整程式與音檔
│   └── tinytalk-pwa/   # TinyTalk 兒童英語完整程式與插圖
└── tests/              # Node 22 內建單元測試（大廳＋子遊戲）
```

## 本機測試與部署

```bash
node --test tests/*.test.mjs
```

每次推送至 `main`，GitHub Actions 會自動執行所有單元測試並將整包離線 PWA 部署至 GitHub Pages。

## 授權與音源聲明

- 程式碼：MIT License
- 注音標準單音（`games/zhuyin-play/assets/audio/zy_01.mp3`～`zy_37.mp3`）：2017 © 教育部，《國語注音符號手冊》開放部件，依「創用 CC 姓名標示 4.0 國際版本（CC BY 4.0）」授權條款提供。
