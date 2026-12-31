// Prompt Diff Lab — Word-level LCS diff, token/cost estimator,
// prompt-injection linter & variable matrix expander.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PromptDiffLab = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const MODELS = [
    { name: 'GPT-4o', inputPer1M: 2.50, outputPer1M: 10.00 },
    { name: 'Claude Sonnet 4', inputPer1M: 3.00, outputPer1M: 15.00 },
    { name: 'Gemini 2.5 Flash', inputPer1M: 0.30, outputPer1M: 2.50 },
    { name: 'Llama 3.3 70B (Groq)', inputPer1M: 0.59, outputPer1M: 0.79 },
  ];

  function estimateTokens(text) {
    if (!text.trim()) return 0;
    const words = text.trim().split(/\s+/).length;
    const chars = text.length;
    return Math.max(1, Math.round((words * 1.3 + chars / 4.2) / 2));
  }

  function estimateCosts(text, expectedOutputTokens = 300) {
    const inputTokens = estimateTokens(text);
    return MODELS.map((m) => ({
      model: m.name,
      inputTokens,
      costPerCall: (inputTokens / 1e6) * m.inputPer1M + (expectedOutputTokens / 1e6) * m.outputPer1M,
      costPer10k: ((inputTokens / 1e6) * m.inputPer1M + (expectedOutputTokens / 1e6) * m.outputPer1M) * 10000,
    }));
  }

  function wordDiff(a, b) {
    const wa = a.split(/(\s+)/).filter((t) => t.length > 0);
    const wb = b.split(/(\s+)/).filter((t) => t.length > 0);
    const m = wa.length, n = wb.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = wa[i] === wb[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const out = [];
    let i = 0, j = 0;
    while (i < m && j < n) {
      if (wa[i] === wb[j]) { out.push({ type: 'same', text: wa[i++] }); j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ type: 'del', text: wa[i++] });
      else out.push({ type: 'add', text: wb[j++] });
    }
    while (i < m) out.push({ type: 'del', text: wa[i++] });
    while (j < n) out.push({ type: 'add', text: wb[j++] });
    return out;
  }

  function lintPrompt(prompt) {
    const issues = [];
    const vars = Array.from(new Set(Array.from(prompt.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)).map((m) => m[1])));
    const hasDelimiter = /```|<[a-z_]+>|<\/[a-z_]+>|"""/i.test(prompt);

    if (vars.length > 0 && !hasDelimiter) {
      issues.push({
        severity: 'WARN',
        title: 'Undelimited User Variables',
        detail: `Variables (${vars.join(', ')}) are not wrapped in XML tags or code fences — higher prompt-injection risk.`,
      });
    }
    if (/ignore\s+(all\s+)?previous|system\s+prompt|override\s+instructions/i.test(prompt)) {
      issues.push({
        severity: 'CRITICAL',
        title: 'Injection-Like Phrase Detected',
        detail: 'Prompt contains phrases commonly used in jailbreaks or instruction overrides.',
      });
    }
    if (!/(json|markdown|bullet|table|schema|format|list)/i.test(prompt)) {
      issues.push({
        severity: 'INFO',
        title: 'No Explicit Output Format',
        detail: 'Specify JSON schema, Markdown bullets, or exact structure to reduce variance.',
      });
    }
    if (/(be concise|short).*(detailed|comprehensive|thorough)|(detailed|comprehensive).*(be concise|short)/i.test(prompt)) {
      issues.push({
        severity: 'WARN',
        title: 'Conflicting Length Instructions',
        detail: 'Prompt asks for both concise/short and detailed/comprehensive responses.',
      });
    }
    let score = 100;
    for (const is of issues) score -= is.severity === 'CRITICAL' ? 40 : is.severity === 'WARN' ? 18 : 6;
    return { score: Math.max(0, score), vars, issues };
  }

  function renderTemplate(prompt, varsObj) {
    return prompt.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k) => (k in varsObj ? varsObj[k] : `{{${k}}}`));
  }

  return { MODELS, estimateTokens, estimateCosts, wordDiff, lintPrompt, renderTemplate };
});
