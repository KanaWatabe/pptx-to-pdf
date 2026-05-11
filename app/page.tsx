"use client";

import { useState, useRef, type DragEvent, type ChangeEvent } from "react";

type Status =
  | { kind: "idle" }
  | { kind: "uploading"; fileName: string }
  | { kind: "converting"; fileName: string }
  | { kind: "done"; fileName: string; pdfUrl: string; pdfName: string }
  | { kind: "error"; message: string };

export default function Home() {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    if (!file.name.toLowerCase().endsWith(".pptx")) {
      setStatus({ kind: "error", message: ".pptxファイルを選択してください" });
      return;
    }

    setStatus({ kind: "uploading", fileName: file.name });

    const formData = new FormData();
    formData.append("file", file);

    try {
      setStatus({ kind: "converting", fileName: file.name });
      const res = await fetch("/api/convert", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `変換に失敗しました (${res.status})`);
      }

      const blob = await res.blob();
      const pdfUrl = URL.createObjectURL(blob);
      const pdfName = file.name.replace(/\.pptx$/i, ".pdf");
      setStatus({ kind: "done", fileName: file.name, pdfUrl, pdfName });
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof Error ? err.message : "不明なエラー",
      });
    }
  }

  function onInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  function reset() {
    if (status.kind === "done") URL.revokeObjectURL(status.pdfUrl);
    setStatus({ kind: "idle" });
    if (inputRef.current) inputRef.current.value = "";
  }

  const busy = status.kind === "uploading" || status.kind === "converting";

  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16 dark:bg-zinc-950">
      <div className="w-full max-w-xl">
        <header className="mb-10 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            PPTX → PDF Converter
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            PowerPointファイルをアップロードしてPDFに変換します
          </p>
        </header>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!busy) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={busy ? undefined : onDrop}
          onClick={() => !busy && inputRef.current?.click()}
          className={[
            "rounded-2xl border-2 border-dashed p-12 text-center transition-colors",
            busy
              ? "cursor-not-allowed border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
              : "cursor-pointer bg-white hover:border-zinc-400 dark:bg-zinc-900 dark:hover:border-zinc-600",
            dragOver
              ? "border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950/30"
              : "border-zinc-300 dark:border-zinc-700",
          ].join(" ")}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            onChange={onInputChange}
            className="hidden"
          />

          {status.kind === "idle" && (
            <>
              <p className="text-base font-medium text-zinc-900 dark:text-zinc-50">
                クリックまたはドラッグ＆ドロップ
              </p>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                .pptx ファイル
              </p>
            </>
          )}

          {(status.kind === "uploading" || status.kind === "converting") && (
            <>
              <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900 dark:border-zinc-700 dark:border-t-zinc-50" />
              <p className="text-base font-medium text-zinc-900 dark:text-zinc-50">
                {status.kind === "uploading" ? "アップロード中..." : "変換中..."}
              </p>
              <p className="mt-1 truncate text-sm text-zinc-500 dark:text-zinc-400">
                {status.fileName}
              </p>
            </>
          )}

          {status.kind === "done" && (
            <>
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
                <svg
                  className="h-6 w-6 text-green-600 dark:text-green-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <p className="text-base font-medium text-zinc-900 dark:text-zinc-50">
                変換完了
              </p>
              <p className="mt-1 truncate text-sm text-zinc-500 dark:text-zinc-400">
                {status.pdfName}
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <a
                  href={status.pdfUrl}
                  download={status.pdfName}
                  className="rounded-full bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  ダウンロード
                </a>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    reset();
                  }}
                  className="rounded-full border border-zinc-300 px-5 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-800"
                >
                  別のファイル
                </button>
              </div>
            </>
          )}

          {status.kind === "error" && (
            <>
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                <svg
                  className="h-6 w-6 text-red-600 dark:text-red-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
              <p className="text-base font-medium text-zinc-900 dark:text-zinc-50">
                エラー
              </p>
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {status.message}
              </p>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  reset();
                }}
                className="mt-5 rounded-full border border-zinc-300 px-5 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-800"
              >
                もう一度
              </button>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-zinc-500 dark:text-zinc-500">
          サーバー側でLibreOfficeを使って変換しています
        </p>
      </div>
    </main>
  );
}
