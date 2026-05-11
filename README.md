# PPTX → PDF Converter

PowerPointファイル（`.pptx`）をアップロードしてPDFに変換するWebアプリ。

サーバー側で LibreOffice (headless) を呼び出して変換するため、レイアウト崩れがほぼなく、Office互換性が高い。

## 構成

- **Frontend / API**: Next.js 16 (App Router, TypeScript, Tailwind CSS)
- **変換エンジン**: LibreOffice (headless) を `soffice --convert-to pdf` で起動
- **デプロイ**: Docker (Railway / Render / Fly.io 等)

## ローカル開発

LibreOffice をインストール（macOSの場合）:

```bash
brew install --cask libreoffice
```

依存をインストールしてdevサーバーを起動:

```bash
npm install
npm run dev
```

`http://localhost:3000` を開く。

> LibreOffice の場所が PATH に通っていない場合は `SOFFICE_BIN` 環境変数で指定:
> ```bash
> SOFFICE_BIN=/Applications/LibreOffice.app/Contents/MacOS/soffice npm run dev
> ```

## デプロイ (Railway)

1. このリポジトリを GitHub に push
2. [Railway](https://railway.app) で **New Project → Deploy from GitHub repo** を選択
3. リポジトリを選ぶと自動で `Dockerfile` を検出してビルド・デプロイ
4. デプロイ完了後、Settings → Networking で **Generate Domain** を押すと公開URLが発行される

環境変数は特に設定不要（`PORT` は Railway が自動注入、`SOFFICE_BIN` は Docker イメージ内で `soffice` に設定済み）。

## デプロイ (Render)

1. このリポジトリを GitHub に push
2. [Render](https://render.com) で **New → Web Service → Build & deploy from a Git repository**
3. Runtime: **Docker** を選択（自動検出されるはず）
4. Plan を選んで Create

## 制限

- 最大ファイルサイズ: 100MB（`app/api/convert/route.ts` の `MAX_BYTES` で変更可）
- リクエストタイムアウト: 300秒（`maxDuration`）
- フォントは Docker イメージに含まれる `fonts-noto-cjk`, `fonts-dejavu`, `fonts-noto-color-emoji` のみ。それ以外のフォントは代替表示される

## ファイル構成

```
.
├── app/
│   ├── api/convert/route.ts   # PPTX → PDF 変換エンドポイント
│   ├── layout.tsx
│   ├── page.tsx               # アップロードUI
│   └── globals.css
├── Dockerfile                  # LibreOffice 入りプロダクションイメージ
├── .dockerignore
├── next.config.ts              # output: 'standalone' for Docker
└── package.json
```
