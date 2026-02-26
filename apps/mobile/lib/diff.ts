export type DiffOp = { op: "equal" | "delete" | "insert"; text: string };

// Splits text into word/whitespace tokens, preserving whitespace so the
// reassembled string is identical to the input.
function tokenize(text: string): string[] {
  return text.split(/(\s+)/).filter(Boolean);
}

// LCS-based word-level diff. Short messages (typical for chat) make the
// O(mn) DP table fast enough with no practical concern.
export function wordDiff(original: string, corrected: string): DiffOp[] {
  const a = tokenize(original);
  const b = tokenize(corrected);
  const m = a.length;
  const n = b.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array(n + 1).fill(0)
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const ops: DiffOp[] = [];
  let i = m;
  let j = n;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
      ops.unshift({ op: "equal", text: a[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      ops.unshift({ op: "insert", text: b[j - 1] });
      j--;
    } else {
      ops.unshift({ op: "delete", text: a[i - 1] });
      i--;
    }
  }

  return ops;
}

export function hasDifferences(ops: DiffOp[]): boolean {
  return ops.some((op) => op.op !== "equal");
}
