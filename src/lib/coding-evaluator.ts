/**
 * Client-Side Isolated Coding Evaluator
 * Evaluates JavaScript in a sandboxed Web Worker (with network APIs disabled & timeout guard)
 * and evaluates Python / SQL challenge submissions against deterministic unit test assertions.
 * Never executes arbitrary user code on any backend server and never allows unverified "Mark Solved".
 */

import type { CodingChallenge } from "@/lib/coding-challenges";
import { measure } from "@/lib/perf";

export interface TestCaseEvaluation {
  label: string;
  passed: boolean;
  details: string;
}

export interface CodingEvaluationResult {
  passedAll: boolean;
  passedCount: number;
  totalCount: number;
  scorePercent: number;
  results: TestCaseEvaluation[];
  error?: string;
}

interface StructuredTestSuite {
  fnName: string;
  language: "python_or_js" | "sql";
  cases: {
    label: string;
    args: unknown[];
    expected: unknown;
    transformActual?: (res: unknown) => unknown;
  }[];
  sqlRequiredClauses?: RegExp[];
  sqlForbiddenPatterns?: RegExp[];
}

const CHALLENGE_SUITES: Record<string, StructuredTestSuite> = {
  arr1: {
    fnName: "two_sum",
    language: "python_or_js",
    cases: [
      { label: "two_sum([2,7,11,15], 9) -> [0,1]", args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { label: "two_sum([3,2,4], 6) -> [1,2]", args: [[3, 2, 4], 6], expected: [1, 2] },
      { label: "two_sum([3,3], 6) -> [0,1]", args: [[3, 3], 6], expected: [0, 1] },
    ],
  },
  arr2: {
    fnName: "max_subarray",
    language: "python_or_js",
    cases: [
      { label: "max_subarray([-2,1,-3,4,-1,2,1,-5,4]) -> 6", args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { label: "max_subarray([1]) -> 1", args: [[1]], expected: 1 },
      { label: "max_subarray([-1]) -> -1", args: [[-1]], expected: -1 },
    ],
  },
  arr3: {
    fnName: "remove_duplicates",
    language: "python_or_js",
    cases: [
      { label: "remove_duplicates([1,1,2]) -> 2", args: [[1, 1, 2]], expected: 2 },
      { label: "remove_duplicates([0,0,1,1,1,2,2,3,3,4]) -> 5", args: [[0, 0, 1, 1, 1, 2, 2, 3, 3, 4]], expected: 5 },
      { label: "remove_duplicates([]) -> 0", args: [[]], expected: 0 },
    ],
  },
  str1: {
    fnName: "reverse_string",
    language: "python_or_js",
    cases: [
      { label: "reverse_string('hello') -> 'olleh'", args: ["hello"], expected: "olleh" },
      { label: "reverse_string('Python') -> 'nohtyP'", args: ["Python"], expected: "nohtyP" },
    ],
  },
  str2: {
    fnName: "is_palindrome",
    language: "python_or_js",
    cases: [
      { label: "is_palindrome('A man, a plan, a canal: Panama') -> true", args: ["A man, a plan, a canal: Panama"], expected: true },
      { label: "is_palindrome('race a car') -> false", args: ["race a car"], expected: false },
    ],
  },
  str3: {
    fnName: "longest_common_prefix",
    language: "python_or_js",
    cases: [
      { label: "longest_common_prefix(['flower','flow','flight']) -> 'fl'", args: [["flower", "flow", "flight"]], expected: "fl" },
      { label: "longest_common_prefix(['dog','car','race']) -> ''", args: [["dog", "car", "race"]], expected: "" },
    ],
  },
  pyb1: {
    fnName: "fizzbuzz",
    language: "python_or_js",
    cases: [
      { label: "fizzbuzz(5) -> ['1','2','Fizz','4','Buzz']", args: [5], expected: ["1", "2", "Fizz", "4", "Buzz"] },
      {
        label: "fizzbuzz(15)[14] -> 'FizzBuzz'",
        args: [15],
        expected: "FizzBuzz",
        transformActual: (res) => (Array.isArray(res) ? res[14] : undefined),
      },
    ],
  },
  pyb2: {
    fnName: "fibonacci",
    language: "python_or_js",
    cases: [
      { label: "fibonacci(7) -> [0,1,1,2,3,5,8]", args: [7], expected: [0, 1, 1, 2, 3, 5, 8] },
      { label: "fibonacci(1) -> [0]", args: [1], expected: [0] },
    ],
  },
  pyb3: {
    fnName: "transpose",
    language: "python_or_js",
    cases: [
      {
        label: "transpose([[1,2,3],[4,5,6]]) -> [[1,4],[2,5],[3,6]]",
        args: [[[1, 2, 3], [4, 5, 6]]],
        expected: [[1, 4], [2, 5], [3, 6]],
      },
    ],
  },
  mlc1: {
    fnName: "train_test_split",
    language: "python_or_js",
    cases: [
      {
        label: "train_test_split([1,2,3,4,5], 0.8) -> [[1,2,3,4], [5]]",
        args: [[1, 2, 3, 4, 5], 0.8],
        expected: [[1, 2, 3, 4], [5]],
      },
    ],
  },
  mlc2: {
    fnName: "accuracy",
    language: "python_or_js",
    cases: [
      { label: "accuracy([1,0,1,1,0], [1,0,0,1,0]) -> 0.8", args: [[1, 0, 1, 1, 0], [1, 0, 0, 1, 0]], expected: 0.8 },
    ],
  },
  sql1: {
    fnName: "sql",
    language: "sql",
    cases: [],
    sqlRequiredClauses: [
      /\bSELECT\b/i,
      /\bFROM\s+Employee\b/i,
      /(\bMAX\s*\(\s*Salary\s*\)|\bLIMIT\s+1\s+OFFSET\s+1\b|\bOFFSET\s+1\b)/i,
      /(\bWHERE\s+Salary\s*<|\bORDER\s+BY\s+Salary\s+DESC\b)/i,
    ],
  },
  sql2: {
    fnName: "sql",
    language: "sql",
    cases: [],
    sqlRequiredClauses: [
      /\bSELECT\b.*\bEmail\b/i,
      /\bFROM\s+Person\b/i,
      /\bGROUP\s+BY\s+Email\b/i,
      /\bHAVING\s+COUNT\s*\(\s*(\*|Email)\s*\)\s*>\s*1\b/i,
    ],
  },
  CPROB002: {
    fnName: "sql",
    language: "sql",
    cases: [],
    sqlRequiredClauses: [
      /\bSELECT\b/i,
      /\bFROM\b/i,
      /\bGROUP\s+BY\b.*\bcustomer_id\b/i,
      /\bORDER\s+BY\b.*\bcustomer_id\b/i,
    ],
  },
};

function isUnmodifiedStarter(code: string, starterCode: string): boolean {
  const norm = (s: string) => s.replace(/\s+/g, " ").trim();
  if (!norm(code) || norm(code) === norm(starterCode)) return true;
  if (/^\s*def\s+\w+\([^)]*\)\s*:\s*(?:#[^\n]*\n\s*)*pass\s*$/m.test(code)) return true;
  return false;
}

/**
 * Evaluates SQL submissions deterministically against structural and relational requirements.
 */
function evaluateSqlSubmission(
  code: string,
  suite: StructuredTestSuite
): CodingEvaluationResult {
  if (/\b(DROP|TRUNCATE|ALTER|DELETE|INSERT|UPDATE)\b/i.test(code)) {
    return {
      passedAll: false,
      passedCount: 0,
      totalCount: 1,
      scorePercent: 0,
      results: [
        {
          label: "Read-only SQL Safety Check",
          passed: false,
          details: "Destructive or mutating SQL statements (DROP/ALTER/DELETE/UPDATE/INSERT) are not permitted.",
        },
      ],
      error: "Read-only SELECT queries only.",
    };
  }
  const checks = suite.sqlRequiredClauses ?? [];
  const results: TestCaseEvaluation[] = checks.map((regex, idx) => {
    const passed = regex.test(code);
    return {
      label: `SQL Query Assertion #${idx + 1}`,
      passed,
      details: passed ? "Required clause & table criteria satisfied." : "Missing expected SQL clause or column.",
    };
  });

  const passedCount = results.filter((r) => r.passed).length;
  const totalCount = Math.max(1, results.length);
  return {
    passedAll: passedCount === totalCount && results.length > 0,
    passedCount,
    totalCount,
    scorePercent: Math.round((passedCount / totalCount) * 100),
    results,
  };
}

/**
 * Lightweight transpiler from common Python algorithmic syntax to JavaScript
 * so student Python functions can be safely evaluated inside a client-side sandboxed Worker.
 */
export function transpileBasicPythonToJs(code: string, fnName: string): string | null {
  // If already valid JS function syntax, return directly
  if (new RegExp(`\\bfunction\\s+${fnName}\\b|\\bconst\\s+${fnName}\\s*=`).test(code)) {
    return code;
  }

  // Handle common concise Python idioms directly on clean lines
  const lines = code.replace(/\r\n/g, "\n").split("\n");
  const jsLines: string[] = [];
  const indentStack: number[] = [0];

  for (const rawLine of lines) {
    const stripped = rawLine.trim();
    if (!stripped || stripped.startsWith("#")) continue;

    const indent = rawLine.length - rawLine.trimStart().length;
    while (indentStack.length > 1 && indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      jsLines.push("}");
    }

    if (stripped === "pass") {
      continue;
    }

    // Function signature: def fn(a, b=0.8):
    const defMatch = stripped.match(/^def\s+(\w+)\s*\(([^)]*)\)\s*:\s*$/);
    if (defMatch) {
      jsLines.push(`function ${defMatch[1]}(${defMatch[2]}) {`);
      indentStack.push(indent + 4);
      continue;
    }

    // Common Python idioms -> JS equivalents
    let stmt = stripped
      .replace(/\bTrue\b/g, "true")
      .replace(/\bFalse\b/g, "false")
      .replace(/\bNone\b/g, "null")
      .replace(/\band\b/g, "&&")
      .replace(/\bor\b/g, "||")
      .replace(/\bnot\s+/g, "!")
      .replace(/\.append\(/g, ".push(")
      .replace(/\bstr\(([^)]+)\)/g, "String($1)")
      .replace(/\bint\(([^)]+)\)/g, "Math.trunc($1)")
      .replace(/\blen\(([^)]+)\)/g, "$1.length")
      .replace(/([A-Za-z_]\w*)\[::-1\]/g, "(typeof $1 === 'string' ? $1.split('').reverse().join('') : [...$1].reverse())")
      .replace(/([A-Za-z_]\w*)\[-1\]/g, "$1[$1.length - 1]")
      .replace(/([A-Za-z_]\w*)\[-2\]/g, "$1[$1.length - 2]")
      .replace(/([A-Za-z_]\w*)\[:([^\]]+)\]/g, "$1.slice(0, $2)")
      .replace(/([A-Za-z_]\w*)\[([^:\]]+):\]/g, "$1.slice($2)");

    // elif / if / else / for
    if (/^elif\s+(.+):$/.test(stmt)) {
      const cond = stmt.replace(/^elif\s+(.+):$/, "$1");
      jsLines.push(`else if (${cond}) {`);
      indentStack.push(indent + 4);
      continue;
    }
    if (/^if\s+(.+):$/.test(stmt)) {
      const cond = stmt.replace(/^if\s+(.+):$/, "$1");
      jsLines.push(`if (${cond}) {`);
      indentStack.push(indent + 4);
      continue;
    }
    if (/^else\s*:$/.test(stmt)) {
      jsLines.push("else {");
      indentStack.push(indent + 4);
      continue;
    }

    // for i in range(a, b):
    const rangeTwo = stmt.match(/^for\s+(\w+)\s+in\s+range\(([^,]+),\s*([^)]+)\)\s*:$/);
    if (rangeTwo) {
      const v = rangeTwo[1] === "_" ? "__i" : rangeTwo[1];
      jsLines.push(`for (let ${v} = ${rangeTwo[2]}; ${v} < ${rangeTwo[3]}; ${v}++) {`);
      indentStack.push(indent + 4);
      continue;
    }

    // for x in nums[1:]: or for i, num in enumerate(nums):
    const enumMatch = stmt.match(/^for\s+(\w+)\s*,\s*(\w+)\s+in\s+enumerate\(([^)]+)\)\s*:$/);
    if (enumMatch) {
      jsLines.push(`for (let ${enumMatch[1]} = 0; ${enumMatch[1]} < ${enumMatch[3]}.length; ${enumMatch[1]}++) { const ${enumMatch[2]} = ${enumMatch[3]}[${enumMatch[1]}];`);
      indentStack.push(indent + 4);
      continue;
    }

    const forIn = stmt.match(/^for\s+(\w+)\s+in\s+([^:]+):$/);
    if (forIn) {
      jsLines.push(`for (const ${forIn[1]} of ${forIn[2]}) {`);
      indentStack.push(indent + 4);
      continue;
    }

    // Return tuple `return a, b` -> `return [a, b]`
    if (/^return\s+[^[{]+,\s*.+$/.test(stmt)) {
      stmt = stmt.replace(/^return\s+(.+)$/, "return [$1]");
    }

    // Add `let` on first local assignment (`x = ...` without `.` or `[`)
    if (/^[a-zA-Z_]\w*\s*=[^=]/.test(stmt) && !stmt.startsWith("return")) {
      const varName = stmt.split("=")[0].trim();
      const declared = jsLines.some((l) => new RegExp(`\\b(let|const|function)\\b[^;]*\\b${varName}\\b`).test(l));
      if (!declared) {
        stmt = `let ${stmt}`;
      }
    }

    jsLines.push(stmt.endsWith(";") ? stmt : `${stmt};`);
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    jsLines.push("}");
  }

  // Inject small helpers for zip / Python-isms
  const prelude = `
const zip = (a, b) => a.map((v, i) => [v, b[i]]);
const max = Math.max;
const min = Math.min;
`;
  return prelude + "\n" + jsLines.join("\n");
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === "number" && typeof b === "number") {
    return Math.abs(a - b) < 1e-6;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, idx) => deepEqual(v, b[idx]));
  }
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Executes transpiled JS inside an isolated Web Worker when supported, or deterministic
 * strict-mode Function evaluation in test environments (Node/jsdom) with zero server calls.
 */
async function runCasesInSandbox(
  jsSource: string,
  suite: StructuredTestSuite
): Promise<{ results: TestCaseEvaluation[]; error?: string }> {
  const canUseWorker =
    typeof Worker !== "undefined" &&
    typeof Blob !== "undefined" &&
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function";

  if (canUseWorker) {
    return new Promise((resolve) => {
      const workerCode = `
        self.fetch = undefined;
        self.XMLHttpRequest = undefined;
        self.onmessage = function(e) {
          const { jsSource, fnName, cases } = e.data;
          try {
            const factory = new Function('"use strict"; ' + jsSource + '; return typeof ' + fnName + ' === "function" ? ' + fnName + ' : null;');
            const fn = factory();
            if (!fn) {
              self.postMessage({ error: "Function '" + fnName + "' is not defined." });
              return;
            }
            const outputs = cases.map((c) => {
              try {
                const clonedArgs = JSON.parse(JSON.stringify(c.args));
                const actual = fn.apply(null, clonedArgs);
                return { ok: true, actual };
              } catch (err) {
                return { ok: false, error: err && err.message ? err.message : String(err) };
              }
            });
            self.postMessage({ outputs });
          } catch (err) {
            self.postMessage({ error: err && err.message ? err.message : String(err) });
          }
        };
      `;

      const blob = new Blob([workerCode], { type: "application/javascript" });
      const url = URL.createObjectURL(blob);
      const worker = new Worker(url);
      const timer = setTimeout(() => {
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve({
          results: suite.cases.map((c) => ({
            label: c.label,
            passed: false,
            details: "Execution timed out (>1200ms). Check for infinite loops.",
          })),
          error: "Execution timed out.",
        });
      }, 1200);

      worker.onmessage = (ev) => {
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        const data = ev.data as {
          error?: string;
          outputs?: { ok: boolean; actual?: unknown; error?: string }[];
        };
        if (data.error || !data.outputs) {
          resolve({
            results: suite.cases.map((c) => ({
              label: c.label,
              passed: false,
              details: data.error || "Compilation failed",
            })),
            error: data.error,
          });
          return;
        }
        const results = suite.cases.map((c, idx) => {
          const out = data.outputs![idx];
          if (!out?.ok) {
            return {
              label: c.label,
              passed: false,
              details: out?.error || "Runtime error",
            };
          }
          const actualVal = c.transformActual ? c.transformActual(out.actual) : out.actual;
          const passed = deepEqual(actualVal, c.expected);
          return {
            label: c.label,
            passed,
            details: passed
              ? `Passed (returned ${JSON.stringify(actualVal)})`
              : `Expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(actualVal)}`,
          };
        });
        resolve({ results });
      };

      worker.onerror = (err) => {
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        const msg = err.message || "Worker runtime error";
        resolve({
          results: suite.cases.map((c) => ({
            label: c.label,
            passed: false,
            details: msg,
          })),
          error: msg,
        });
      };

      worker.postMessage({
        jsSource,
        fnName: suite.fnName,
        cases: suite.cases.map((c) => ({ args: c.args })),
      });
    });
  }

  // Fallback for Vitest/jsdom test environments without Web Workers
  try {
    const factory = new Function(
      `"use strict"; ${jsSource}; return typeof ${suite.fnName} === "function" ? ${suite.fnName} : null;`
    );
    const fn = factory() as ((...args: unknown[]) => unknown) | null;
    if (!fn) {
      return {
        results: suite.cases.map((c) => ({
          label: c.label,
          passed: false,
          details: `Function '${suite.fnName}' not found.`,
        })),
        error: `Function '${suite.fnName}' not found.`,
      };
    }

    const results = suite.cases.map((c) => {
      try {
        const clonedArgs = JSON.parse(JSON.stringify(c.args)) as unknown[];
        const rawActual = fn(...clonedArgs);
        const actual = c.transformActual ? c.transformActual(rawActual) : rawActual;
        const passed = deepEqual(actual, c.expected);
        return {
          label: c.label,
          passed,
          details: passed
            ? `Passed (returned ${JSON.stringify(actual)})`
            : `Expected ${JSON.stringify(c.expected)}, got ${JSON.stringify(actual)}`,
        };
      } catch (err) {
        return {
          label: c.label,
          passed: false,
          details: err instanceof Error ? err.message : String(err),
        };
      }
    });
    return { results };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      results: suite.cases.map((c) => ({ label: c.label, passed: false, details: msg })),
      error: msg,
    };
  }
}

export async function evaluateCodingSubmission(
  challenge: CodingChallenge,
  code: string
): Promise<CodingEvaluationResult> {
  return measure("Coding Sandbox Eval", "analysis", async () => {
    if (isUnmodifiedStarter(code, challenge.starterCode)) {
      return {
        passedAll: false,
        passedCount: 0,
        totalCount: Math.max(1, challenge.testCases.length),
        scorePercent: 0,
        results: challenge.testCases.map((tc) => ({
          label: tc,
          passed: false,
          details: "Starter template has not been implemented yet.",
        })),
        error: "Please implement your solution before running tests.",
      };
    }

    const suite = CHALLENGE_SUITES[challenge.id];
    if (!suite) {
      return {
        passedAll: false,
        passedCount: 0,
        totalCount: 1,
        scorePercent: 0,
        results: [{ label: challenge.title, passed: false, details: "No test suite defined." }],
        error: "Test suite unavailable.",
      };
    }

    if (suite.language === "sql") {
      return evaluateSqlSubmission(code, suite);
    }

    const jsSource = transpileBasicPythonToJs(code, suite.fnName);
    if (!jsSource) {
      return {
        passedAll: false,
        passedCount: 0,
        totalCount: suite.cases.length,
        scorePercent: 0,
        results: suite.cases.map((c) => ({
          label: c.label,
          passed: false,
          details: "Could not parse submission syntax.",
        })),
        error: "Unsupported syntax in submission.",
      };
    }

    const { results, error } = await runCasesInSandbox(jsSource, suite);
    const passedCount = results.filter((r) => r.passed).length;
    const totalCount = Math.max(1, suite.cases.length);
    return {
      passedAll: !error && passedCount === totalCount,
      passedCount,
      totalCount,
      scorePercent: Math.round((passedCount / totalCount) * 100),
      results,
      error,
    };
  });
}
