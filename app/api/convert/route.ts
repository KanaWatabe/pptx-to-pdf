import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

const SOFFICE_BIN = process.env.SOFFICE_BIN ?? "soffice";
const MAX_BYTES = 100 * 1024 * 1024;

export async function POST(request: Request) {
  let workDir: string | null = null;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return new Response("ファイルが含まれていません", { status: 400 });
    }

    if (!file.name.toLowerCase().endsWith(".pptx")) {
      return new Response(".pptxファイルのみ対応しています", { status: 400 });
    }

    if (file.size === 0) {
      return new Response("空のファイルです", { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return new Response("ファイルサイズが100MBを超えています", {
        status: 413,
      });
    }

    workDir = await mkdtemp(path.join(tmpdir(), "pptx-"));
    const baseName = "input";
    const inputPath = path.join(workDir, `${baseName}.pptx`);
    const outputPath = path.join(workDir, `${baseName}.pdf`);

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(inputPath, buffer);

    await runLibreOffice(inputPath, workDir);

    const pdf = await readFile(outputPath);

    const downloadName = encodeURIComponent(
      file.name.replace(/\.pptx$/i, ".pdf"),
    );

    return new Response(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename*=UTF-8''${downloadName}`,
        "Content-Length": String(pdf.length),
      },
    });
  } catch (err) {
    console.error("conversion failed:", err);
    const message =
      err instanceof Error ? err.message : "変換中にエラーが発生しました";
    return new Response(message, { status: 500 });
  } finally {
    if (workDir) {
      rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}

function runLibreOffice(inputPath: string, outDir: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      SOFFICE_BIN,
      [
        "--headless",
        "--norestore",
        "--nofirststartwizard",
        "--nolockcheck",
        "--convert-to",
        "pdf",
        "--outdir",
        outDir,
        inputPath,
      ],
      {
        env: {
          ...process.env,
          HOME: outDir,
        },
      },
    );

    let stderr = "";
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    proc.on("error", (err) => {
      reject(
        new Error(
          `LibreOfficeを起動できません (${SOFFICE_BIN}): ${err.message}`,
        ),
      );
    });
    proc.on("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(
            `LibreOfficeがコード${code}で終了しました: ${stderr.trim() || "(no stderr)"}`,
          ),
        );
      }
    });
  });
}
