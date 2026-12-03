// scripts/code-coloring.js

const KEYWORDS = new Set([
  "const", "let", "var", "function", "class", "new", "typeof",
  "instanceof", "in", "of", "void", "delete", "async", "extends",
  "static", "get", "set", "super", "this"
]);

const CONTROL_KEYWORDS = new Set([
  "if", "else", "for", "while", "do", "switch", "case", "break",
  "continue", "return", "try", "catch", "finally", "throw", "await",
  "import", "from", "export", "default", "yield"
]);

const BOOLEANS = new Set(["true", "false", "null", "undefined", "NaN", "Infinity"]);

export function escapeCodeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Detects token types in source code and returns HTML using styles/code.css classes.
 */
export function colorizeCode(sourceText) {
  const code = String(sourceText ?? "");
  const tokenPattern = new RegExp(
    [
      "\\/\\/[^\\n]*",                                                    // Line comment
      "\\/\\*[\\s\\S]*?\\*\\/",                                          // Block comment
      "\"(?:\\\\.|[^\"\\\\])*\"",                                        // Double-quoted string
      "'(?:\\\\.|[^'\\\\])*'",                                          // Single-quoted string
      "`(?:\\\\.|[^`\\\\])*`",                                          // Template string
      "\\b0[xX][0-9a-fA-F]+\\b|\\b0[bB][01]+\\b|\\b0[oO][0-7]+\\b|\\b\\d+(?:\\.\\d+)?n?\\b", // Number
      "\\b[a-zA-Z_$][a-zA-Z0-9_$]*\\b(?=\\s*\\()",                        // Function call name
      "\\b[a-zA-Z_$][a-zA-Z0-9_$]*\\b(?=\\s*\\[)",                        // Array identifier
      "\\b[a-zA-Z_$][a-zA-Z0-9_$]*\\b(?=\\s*\\.)",                        // Object / namespace before dot
      "\\b[a-zA-Z_$][a-zA-Z0-9_$]*\\b",                                  // Identifier / keyword / boolean
      "[()]",                                                             // Parentheses
      "[\\[\\]]",                                                         // Brackets (array literals/index)
      "[{}]",                                                             // Braces (object/block)
      "(?:===|!==|==|!=|<=|>=|=>|&&|\\|\\||\\?\\?|\\+\\+|--|[+\\-*/%=<>!&|^~?:])", // Operators
      "[.,;]"                                                             // Punctuation
    ].join("|"),
    "g"
  );

  let html = "";
  let lastIndex = 0;
  let match;

  while ((match = tokenPattern.exec(code)) !== null) {
    if (match.index > lastIndex) {
      html += escapeCodeHtml(code.slice(lastIndex, match.index));
    }

    const token = match[0];
    const nextChar = code[match.index + token.length] || "";
    const cssClass = detectTokenClass(token, nextChar, code, match.index + token.length);

    if (cssClass) {
      html += `<span class="${cssClass}">${escapeCodeHtml(token)}</span>`;
    } else {
      html += escapeCodeHtml(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < code.length) {
    html += escapeCodeHtml(code.slice(lastIndex));
  }

  return html;
}

function detectTokenClass(token, nextChar, fullCode, afterIndex) {
  // 1. Comments
  if (token.startsWith("//") || token.startsWith("/*")) {
    return "comment";
  }

  // 2. Strings
  if (token.startsWith('"') || token.startsWith("'") || token.startsWith("`")) {
    return "string";
  }

  // 3. Numbers
  if (/^(?:0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|\d+(?:\.\d+)?n?)$/.test(token)) {
    return "number";
  }

  // 4. Parentheses, Brackets, Braces
  if (token === "(" || token === ")") {
    return "parenthese";
  }
  if (token === "[" || token === "]") {
    return "array";
  }
  if (token === "{" || token === "}") {
    return "object";
  }

  // 5. Booleans & special literals
  if (BOOLEANS.has(token)) {
    return "boolean";
  }

  // 6. Control & standard keywords
  if (CONTROL_KEYWORDS.has(token)) {
    return "control-keyword";
  }
  if (KEYWORDS.has(token)) {
    return "keyword";
  }

  // 7. Function name (followed by "(" with optional whitespace)
  const restSlice = fullCode.slice(afterIndex);
  if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(token)) {
    if (/^\s*\(/.test(restSlice)) {
      return "function";
    }
    if (/^\s*\[/.test(restSlice)) {
      return "array";
    }
    if (/^\s*\./.test(restSlice)) {
      return "object";
    }
    return "variable";
  }

  // 8. Operators & punctuation
  if (/^[.,;]$/.test(token)) {
    return "punctuation";
  }
  if (nextChar) {
    return "operator";
  }
  return "operator";
}

/**
 * Renders colorized code into a target DOM element with `.codefont` and `.code-surface`.
 */
export function renderColoredCodeElement(element, sourceText) {
  if (!element) return;
  element.classList.add("codefont", "code-surface");
  element.innerHTML = colorizeCode(sourceText);
}

/**
 * Automatically colorizes all elements with [data-code-color] on the page.
 */
export function applyCodeColoringToPage(root = document) {
  const targets = root.querySelectorAll("[data-code-color]");
  targets.forEach((el) => {
    const raw = el.dataset.codeColor ? el.dataset.codeColor : el.textContent;
    renderColoredCodeElement(el, raw);
  });
}

// Auto-run once DOM is ready
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => applyCodeColoringToPage());
  } else {
    applyCodeColoringToPage();
  }
}
