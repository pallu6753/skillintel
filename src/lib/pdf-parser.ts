/**
 * Local PDF & Text Resume Parser with dynamically imported pdfjs-dist
 * and Vite-bundled local worker (zero external CDN dependency).
 */

import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.js?url";
import { measure } from "@/lib/perf";

export const MAX_RESUME_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface ResumeLayoutDiagnostics {
  wordCount: number;
  avgWordsPerPage: number;
  hasExcessiveDensity: boolean;
  missingSections: string[];
  warnings: string[];
}

export interface ImpactEvaluationResult {
  impactScore: number;
  strongActionVerbsFound: string[];
  impactBulletsCount: number;
  actionToolMetricBullets: string[];
}

const STRONG_ACTION_VERBS = [
  "architected",
  "automated",
  "built",
  "created",
  "deployed",
  "designed",
  "developed",
  "engineered",
  "implemented",
  "improved",
  "increased",
  "led",
  "managed",
  "optimized",
  "published",
  "reduced",
  "resolved",
  "streamlined",
  "trained",
];

const METRIC_PATTERN =
  /(?:\d+(?:\.\d+)?%|\$\s*\d[\d,.]*|\b\d+\+?\s*(?:users|clients|ms|s|sec|seconds|x|hours|hrs|days|records|rows|models|accuracy|roc-auc|f1|latency|requests|endpoints)\b)/i;

/**
 * Evaluates resume impact rigor by detecting strong action verbs combined with
 * technical tools/skills and quantified outcomes ("Action Verb + Tool/Skill + Metric").
 */
export function evaluateResumeImpact(
  text: string,
  detectedSkills: string[]
): ImpactEvaluationResult {
  const lower = text.toLowerCase();
  const strongActionVerbsFound = STRONG_ACTION_VERBS.filter((v) =>
    new RegExp(`\\b${v}\\b`, "i").test(lower)
  );

  const lines = text
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 20);

  const actionToolMetricBullets: string[] = [];
  let actionVerbBullets = 0;

  for (const line of lines) {
    const hasVerb = STRONG_ACTION_VERBS.some((v) =>
      new RegExp(`\\b${v}\\b`, "i").test(line)
    );
    const hasSkillOrTool = detectedSkills.some((sk) =>
      line.toLowerCase().includes(sk.toLowerCase())
    );
    const hasMetric = METRIC_PATTERN.test(line);

    if (hasVerb) actionVerbBullets++;
    if (hasVerb && hasMetric && (hasSkillOrTool || line.length >= 35)) {
      actionToolMetricBullets.push(line.slice(0, 140));
    }
  }

  const verbCoverage = Math.min(100, Math.round((strongActionVerbsFound.length / 6) * 100));
  const impactCoverage = Math.min(
    100,
    Math.round((actionToolMetricBullets.length / 3) * 100)
  );
  const densityBonus = actionVerbBullets >= 4 ? 100 : Math.round((actionVerbBullets / 4) * 100);

  const impactScore = Math.min(
    100,
    Math.round(verbCoverage * 0.35 + impactCoverage * 0.45 + densityBonus * 0.2)
  );

  return {
    impactScore,
    strongActionVerbsFound,
    impactBulletsCount: actionToolMetricBullets.length,
    actionToolMetricBullets: actionToolMetricBullets.slice(0, 5),
  };
}

export function analyzeResumeLayout(text: string, pageCount: number): ResumeLayoutDiagnostics {
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const safePages = Math.max(1, pageCount);
  const avgWordsPerPage = Math.round(wordCount / safePages);
  const hasExcessiveDensity = avgWordsPerPage > 650;

  const missingSections: string[] = [];
  if (!/(@|\+?\d[\d\s-]{7,}|linkedin\.com|github\.com|phone|email)/i.test(text)) {
    missingSections.push("Contact Info");
  }
  if (!/education|academic|university|college|degree|b\.?e|b\.?tech|b\.?sc|m\.?sc/i.test(text)) {
    missingSections.push("Education");
  }
  if (!/experience|work|internship|employment|career|engineer|analyst|developer/i.test(text)) {
    missingSections.push("Experience");
  }
  if (!/skills|technical|technologies|tools|stack|languages/i.test(text)) {
    missingSections.push("Skills");
  }
  if (!/project|portfolio|built|developed|implemented|architected/i.test(text)) {
    missingSections.push("Projects");
  }

  const warnings: string[] = [];
  if (wordCount < 80) {
    warnings.push("Very low word count detected (< 80 words) — resume may be sparse or partially image-based.");
  }
  if (hasExcessiveDensity) {
    warnings.push(
      `High text density (${avgWordsPerPage} words/page). Consider trimming bullets for better ATS readability.`
    );
  }
  if (missingSections.length > 0) {
    warnings.push(`Missing standard section headers: ${missingSections.join(", ")}.`);
  }

  return {
    wordCount,
    avgWordsPerPage,
    hasExcessiveDensity,
    missingSections,
    warnings,
  };
}

async function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === "function") return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Could not read text content from this file."));
    reader.readAsText(file);
  });
}

async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === "function") return file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(new Error("Could not read binary content from PDF file."));
    reader.readAsArrayBuffer(file);
  });
}

export interface ParsedResumeFileResult {
  text: string;
  pageCount: number;
  fileName: string;
  layoutDiagnostics: ResumeLayoutDiagnostics;
}

export async function extractTextFromResumeFile(file: File): Promise<ParsedResumeFileResult> {
  return measure("PDF Resume Parse", "analysis", async () => {
    if (!file) {
      throw new Error("No file selected.");
    }
    if (file.size === 0) {
      throw new Error("The selected file is empty.");
    }
    if (file.size > MAX_RESUME_FILE_BYTES) {
      throw new Error("File exceeds the 10 MB size limit. Please upload a smaller resume.");
    }

    const lowerName = file.name.toLowerCase();
    const isPdf = file.type === "application/pdf" || lowerName.endsWith(".pdf");
    const isTextLike = /\.(txt|md|doc|docx)$/i.test(lowerName) || file.type.startsWith("text/");

    if (!isPdf && !isTextLike) {
      throw new Error("Unsupported file format. Please upload a .pdf, .txt, .md, .doc, or .docx file.");
    }

    if (!isPdf) {
      const rawText = await readFileAsText(file);
      const cleaned = rawText.trim().slice(0, 500_000);
      if (!cleaned) {
        throw new Error("Could not read text content from this file.");
      }
      return {
        text: cleaned,
        pageCount: 1,
        fileName: file.name,
        layoutDiagnostics: analyzeResumeLayout(cleaned, 1),
      };
    }

    const buffer = await readFileAsArrayBuffer(file);
    const headerBytes = new Uint8Array(buffer.slice(0, 5));
    const signature = String.fromCharCode(...headerBytes);
    if (!signature.startsWith("%PDF-")) {
      throw new Error("Invalid or corrupted PDF file (missing PDF header).");
    }

    const pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;

    if (!pdf || pdf.numPages === 0) {
      throw new Error("This PDF contains zero readable pages.");
    }

    let extracted = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ("str" in item && typeof item.str === "string" ? item.str : ""))
        .join(" ");
      extracted += pageText + "\n";
    }

    const cleaned = extracted.trim().slice(0, 500_000);
    if (!cleaned) {
      throw new Error(
        "No selectable text found in this PDF (it may be a scanned image). Please paste your resume text instead."
      );
    }

    return {
      text: cleaned,
      pageCount: pdf.numPages,
      fileName: file.name,
      layoutDiagnostics: analyzeResumeLayout(cleaned, pdf.numPages),
    };
  });
}
