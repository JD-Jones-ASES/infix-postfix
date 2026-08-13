/**
 * Tokenizing, shunting-yard conversion, and postfix evaluation
 * for The Shunting Yard. Works in the browser (global ShuntingYard)
 * and in Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ShuntingYard = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const OPERATORS = {
    "+": { id: "+", prec: 1, assoc: "left", arity: 2, symbol: "+", label: "+" },
    "-": { id: "-", prec: 1, assoc: "left", arity: 2, symbol: "−", label: "−" },
    "*": { id: "*", prec: 2, assoc: "left", arity: 2, symbol: "×", label: "×" },
    "/": { id: "/", prec: 2, assoc: "left", arity: 2, symbol: "÷", label: "÷" },
    "%": { id: "%", prec: 2, assoc: "left", arity: 2, symbol: "%", label: "%" },
    "^": { id: "^", prec: 4, assoc: "right", arity: 2, symbol: "^", label: "^" },
    "u-": { id: "u-", prec: 3, assoc: "right", arity: 1, symbol: "−", label: "neg" },
    "u+": { id: "u+", prec: 3, assoc: "right", arity: 1, symbol: "+", label: "pos" },
  };

  const FUNCTIONS = {
    sqrt: { arity: 1, label: "sqrt" },
    abs: { arity: 1, label: "abs" },
    ln: { arity: 1, label: "ln" },
    log: { arity: 1, label: "log" },
    exp: { arity: 1, label: "exp" },
    sin: { arity: 1, label: "sin" },
    cos: { arity: 1, label: "cos" },
    tan: { arity: 1, label: "tan" },
    floor: { arity: 1, label: "floor" },
    ceil: { arity: 1, label: "ceil" },
  };

  const CONSTANTS = {
    pi: Math.PI,
    π: Math.PI,
    e: Math.E,
  };

  const ANGLE_MODES = [
    { id: "degrees", label: "Degrees", blurb: "sin, cos, tan use degrees" },
    { id: "radians", label: "Radians", blurb: "sin, cos, tan use radians" },
  ];

  const EXAMPLES = [
    { label: "3 + 4 × 2", source: "3 + 4 * 2" },
    { label: "(3 + 4) × 2", source: "(3 + 4) * 2" },
    { label: "2 ^ 3 ^ 2", source: "2 ^ 3 ^ 2" },
    { label: "−2 ^ 2", source: "-2 ^ 2" },
    { label: "2(3 + 4)", source: "2(3 + 4)" },
    { label: "√16 ÷ 2", source: "sqrt(16) / 2" },
    { label: "2π", source: "2π" },
    { label: "(1 + 2)(3 − 4)", source: "(1 + 2)(3 - 4)" },
  ];

  const DEFAULT_CONFIG = {
    angleMode: "degrees",
    expression: "3 + 4 * 2",
  };

  const CHAR_OPS = {
    "+": "+",
    "-": "-",
    "−": "-",
    "*": "*",
    "×": "*",
    "·": "*",
    "/": "/",
    "÷": "/",
    "^": "^",
    "%": "%",
  };

  function cloneToken(token) {
    return Object.assign({}, token);
  }

  function fail(message, index, source) {
    return {
      ok: false,
      error: {
        message: message,
        index: typeof index === "number" ? index : 0,
        source: source || "",
      },
    };
  }

  function isDigit(ch) {
    return ch >= "0" && ch <= "9";
  }

  function isIdentStart(ch) {
    return /[A-Za-zπ]/.test(ch);
  }

  function isIdentPart(ch) {
    return /[A-Za-z0-9π]/.test(ch);
  }

  function formatNumber(value) {
    if (typeof value !== "number" || Number.isNaN(value)) {
      return "NaN";
    }
    if (value === Infinity) {
      return "∞";
    }
    if (value === -Infinity) {
      return "−∞";
    }
    if (Object.is(value, -0)) {
      return "0";
    }
    const abs = Math.abs(value);
    if (abs !== 0 && (abs >= 1e12 || abs < 1e-9)) {
      return value.toExponential(6).replace(/e\+/, "e");
    }
    const rounded = Math.round(value * 1e12) / 1e12;
    let text = String(rounded);
    if (text.includes("e") || text.includes("E")) {
      return text.replace(/e\+/, "e");
    }
    if (text.includes(".")) {
      text = text.replace(/\.?0+$/, "");
    }
    return text === "-0" ? "0" : text;
  }

  function tokenLabel(token) {
    if (!token) {
      return "";
    }
    if (token.type === "number") {
      return formatNumber(token.value);
    }
    if (token.type === "constant") {
      return token.value === "e" ? "e" : "π";
    }
    if (token.type === "function") {
      return token.value;
    }
    if (token.type === "operator") {
      return OPERATORS[token.value] ? OPERATORS[token.value].label : token.value;
    }
    if (token.type === "lparen") {
      return "(";
    }
    if (token.type === "rparen") {
      return ")";
    }
    return token.text || "";
  }

  function formatTokens(tokens) {
    return (tokens || []).map(tokenLabel).join(" ");
  }

  function prettyOperator(id) {
    return OPERATORS[id] ? OPERATORS[id].symbol : id;
  }

  function applyBinary(op, a, b) {
    switch (op) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "*":
        return a * b;
      case "/":
        if (b === 0) {
          return { error: "Division by zero" };
        }
        return a / b;
      case "%":
        if (b === 0) {
          return { error: "Division by zero" };
        }
        return a % b;
      case "^":
        return Math.pow(a, b);
      default:
        return { error: "Unknown operator " + op };
    }
  }

  function toRadians(value, angleMode) {
    return angleMode === "degrees" ? (value * Math.PI) / 180 : value;
  }

  function applyFunction(name, value, angleMode) {
    switch (name) {
      case "sqrt":
        if (value < 0) {
          return { error: "Square root of a negative number" };
        }
        return Math.sqrt(value);
      case "abs":
        return Math.abs(value);
      case "ln":
        if (value <= 0) {
          return { error: "ln is only defined for positive numbers" };
        }
        return Math.log(value);
      case "log":
        if (value <= 0) {
          return { error: "log is only defined for positive numbers" };
        }
        return Math.log10(value);
      case "exp":
        return Math.exp(value);
      case "sin":
        return Math.sin(toRadians(value, angleMode));
      case "cos":
        return Math.cos(toRadians(value, angleMode));
      case "tan": {
        const rad = toRadians(value, angleMode);
        const turned = rad / (Math.PI / 2);
        if (Math.abs(turned % 2) === 1) {
          return { error: "Tangent is undefined at this angle" };
        }
        return Math.tan(rad);
      }
      case "floor":
        return Math.floor(value);
      case "ceil":
        return Math.ceil(value);
      default:
        return { error: "Unknown function " + name };
    }
  }

  function scanNumber(source, start) {
    let i = start;
    let seenDot = false;
    if (source[i] === ".") {
      seenDot = true;
      i += 1;
      if (!isDigit(source[i])) {
        return null;
      }
    }
    while (i < source.length && isDigit(source[i])) {
      i += 1;
    }
    if (!seenDot && source[i] === ".") {
      seenDot = true;
      i += 1;
      while (i < source.length && isDigit(source[i])) {
        i += 1;
      }
    }
    const text = source.slice(start, i);
    if (text === "." || text === "") {
      return null;
    }
    const value = Number(text);
    if (!Number.isFinite(value)) {
      return { error: "Number is too large", index: start, end: i };
    }
    return {
      token: {
        type: "number",
        value: value,
        text: text,
        index: start,
      },
      end: i,
    };
  }

  function scanIdent(source, start) {
    let i = start;
    if (source[i] === "π") {
      i += 1;
    } else {
      while (i < source.length && isIdentPart(source[i]) && source[i] !== "π") {
        i += 1;
      }
    }
    const text = source.slice(start, i);
    const lower = text.toLowerCase();
    if (lower === "pi" || text === "π") {
      return {
        token: {
          type: "constant",
          value: "pi",
          number: Math.PI,
          text: text,
          index: start,
        },
        end: i,
      };
    }
    if (lower === "e") {
      return {
        token: {
          type: "constant",
          value: "e",
          number: Math.E,
          text: text,
          index: start,
        },
        end: i,
      };
    }
    if (FUNCTIONS[lower]) {
      return {
        token: {
          type: "function",
          value: lower,
          text: text,
          index: start,
        },
        end: i,
      };
    }
    return { error: "Unknown name \"" + text + "\"", index: start, end: i };
  }

  function rawTokenize(source) {
    const tokens = [];
    let i = 0;
    while (i < source.length) {
      const ch = source[i];
      if (/\s/.test(ch)) {
        i += 1;
        continue;
      }
      if (isDigit(ch) || (ch === "." && isDigit(source[i + 1]))) {
        const scanned = scanNumber(source, i);
        if (!scanned) {
          return fail("Unexpected character \".\"", i, source);
        }
        if (scanned.error) {
          return fail(scanned.error, scanned.index, source);
        }
        tokens.push(scanned.token);
        i = scanned.end;
        continue;
      }
      if (ch === "√") {
        tokens.push({
          type: "function",
          value: "sqrt",
          text: "√",
          index: i,
        });
        i += 1;
        continue;
      }
      if (isIdentStart(ch)) {
        const scanned = scanIdent(source, i);
        if (scanned.error) {
          return fail(scanned.error, scanned.index, source);
        }
        tokens.push(scanned.token);
        i = scanned.end;
        continue;
      }
      if (ch === "(") {
        tokens.push({ type: "lparen", text: "(", index: i });
        i += 1;
        continue;
      }
      if (ch === ")") {
        tokens.push({ type: "rparen", text: ")", index: i });
        i += 1;
        continue;
      }
      if (source.slice(i, i + 2) === "**") {
        tokens.push({
          type: "operator",
          value: "^",
          text: "**",
          index: i,
        });
        i += 2;
        continue;
      }
      if (CHAR_OPS[ch]) {
        tokens.push({
          type: "operator",
          value: CHAR_OPS[ch],
          text: ch,
          index: i,
        });
        i += 1;
        continue;
      }
      return fail("Unexpected character \"" + ch + "\"", i, source);
    }
    return { ok: true, tokens: tokens };
  }

  function canBeUnary(prev) {
    return (
      !prev ||
      prev.type === "operator" ||
      prev.type === "lparen" ||
      prev.type === "function"
    );
  }

  function classifyUnary(tokens) {
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const token = cloneToken(tokens[i]);
      const prev = out.length ? out[out.length - 1] : null;
      if (token.type === "operator" && (token.value === "-" || token.value === "+") && canBeUnary(prev)) {
        token.value = token.value === "-" ? "u-" : "u+";
      }
      out.push(token);
    }
    return out;
  }

  function isValueLike(token) {
    return token.type === "number" || token.type === "constant" || token.type === "rparen";
  }

  function isStartLike(token) {
    return (
      token.type === "number" ||
      token.type === "constant" ||
      token.type === "lparen" ||
      token.type === "function"
    );
  }

  function insertImplicitMultiplication(tokens) {
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      const prev = out.length ? out[out.length - 1] : null;
      if (prev && isValueLike(prev) && isStartLike(token)) {
        out.push({
          type: "operator",
          value: "*",
          text: "×",
          implicit: true,
          index: token.index,
        });
      }
      out.push(token);
    }
    return out;
  }

  function validateTokens(tokens, source) {
    if (!tokens.length) {
      return fail("Enter an expression", 0, source);
    }

    const first = tokens[0];
    if (first.type === "operator" && first.value !== "u-" && first.value !== "u+") {
      return fail("Expression cannot start with " + tokenLabel(first), first.index, source);
    }
    if (first.type === "rparen") {
      return fail("This closing parenthesis has no match", first.index, source);
    }

    let depth = 0;
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      const next = i + 1 < tokens.length ? tokens[i + 1] : null;

      if (token.type === "lparen") {
        depth += 1;
        if (next && next.type === "rparen") {
          return fail("Empty parentheses", token.index, source);
        }
        if (next && next.type === "operator" && next.value !== "u-" && next.value !== "u+") {
          return fail("Missing a value after \"(\"", token.index, source);
        }
      }
      if (token.type === "rparen") {
        depth -= 1;
        if (depth < 0) {
          return fail("This closing parenthesis has no match", token.index, source);
        }
      }
      if (token.type === "function" && (!next || next.type !== "lparen")) {
        return fail("Function " + token.value + " needs parentheses: " + token.value + "(...)", token.index, source);
      }
      if (token.type === "operator" && next && next.type === "operator" && next.value !== "u-" && next.value !== "u+") {
        return fail("Two operators in a row", next.index, source);
      }
      if ((token.type === "number" || token.type === "constant" || token.type === "rparen") &&
          next &&
          (next.type === "number" || next.type === "constant")) {
        return fail("Missing an operator", next.index, source);
      }
    }

    if (depth > 0) {
      return fail("Missing a closing parenthesis", source.length, source);
    }

    const last = tokens[tokens.length - 1];
    if (last.type === "operator" || last.type === "function" || last.type === "lparen") {
      return fail("Expression cannot end here", last.index, source);
    }

    return { ok: true };
  }

  function tokenize(source) {
    const text = String(source == null ? "" : source);
    const raw = rawTokenize(text);
    if (!raw.ok) {
      return raw;
    }
    const withUnary = classifyUnary(raw.tokens);
    const withImplicit = insertImplicitMultiplication(withUnary);
    const valid = validateTokens(withImplicit, text);
    if (!valid.ok) {
      return valid;
    }
    return { ok: true, tokens: withImplicit, source: text };
  }

  function shouldPop(top, incoming) {
    if (incoming.value === "u-" || incoming.value === "u+") {
      return false;
    }
    if (!top || top.type !== "operator") {
      return false;
    }
    if ((top.value === "u-" || top.value === "u+") && incoming.value === "^") {
      return false;
    }
    const topInfo = OPERATORS[top.value];
    const inInfo = OPERATORS[incoming.value];
    if (!topInfo || !inInfo) {
      return false;
    }
    if (topInfo.prec > inInfo.prec) {
      return true;
    }
    if (topInfo.prec === inInfo.prec && inInfo.assoc === "left") {
      return true;
    }
    return false;
  }

  function infixToPostfix(tokens, source) {
    const output = [];
    const stack = [];
    const unread = tokens.slice();
    const steps = [];

    function snap(kind, message, token) {
      steps.push({
        phase: "convert",
        kind: kind,
        message: message,
        token: token ? cloneToken(token) : null,
        output: output.map(cloneToken),
        opStack: stack.map(cloneToken),
        unread: unread.map(cloneToken),
      });
    }

    snap(
      "start",
      "Tokens are lined up. Numbers ride the output track; operators wait on the siding.",
      null
    );

    while (unread.length) {
      const token = unread.shift();

      if (token.type === "number") {
        output.push(token);
        snap("output", "Number " + tokenLabel(token) + " goes straight to the output track.", token);
        continue;
      }

      if (token.type === "constant") {
        output.push(token);
        snap(
          "output",
          "Constant " +
            tokenLabel(token) +
            " = " +
            formatNumber(token.number) +
            " goes to the output track.",
          token
        );
        continue;
      }

      if (token.type === "function") {
        stack.push(token);
        snap(
          "push-fn",
          "Function " + token.value + " waits on the siding until its argument is finished.",
          token
        );
        continue;
      }

      if (token.type === "lparen") {
        stack.push(token);
        snap("push-paren", "Open parenthesis waits on the siding as a stopper.", token);
        continue;
      }

      if (token.type === "rparen") {
        let found = false;
        while (stack.length) {
          const top = stack[stack.length - 1];
          if (top.type === "lparen") {
            found = true;
            break;
          }
          output.push(stack.pop());
          snap(
            "pop-paren",
            tokenLabel(output[output.length - 1]) +
              " leaves the siding onto the output (still inside parentheses).",
            token
          );
        }
        if (!found) {
          return fail("This closing parenthesis has no match", token.index, source);
        }
        stack.pop();
        snap("discard-paren", "The matching parenthesis is discarded — it was only a stopper.", token);
        if (stack.length && stack[stack.length - 1].type === "function") {
          const fn = stack.pop();
          output.push(fn);
          snap(
            "pop-fn",
            fn.value + " leaves the siding now that its argument is complete.",
            fn
          );
        }
        continue;
      }

      if (token.type === "operator") {
        while (stack.length && shouldPop(stack[stack.length - 1], token)) {
          const popped = stack.pop();
          output.push(popped);
          const incoming = OPERATORS[token.value];
          const leaving = OPERATORS[popped.value];
          let why = tokenLabel(popped) + " leaves the siding before " + tokenLabel(token) + " can wait.";
          if (leaving && incoming) {
            if (leaving.prec > incoming.prec) {
              why =
                prettyOperator(popped.value) +
                " (precedence " +
                leaving.prec +
                ") binds tighter than " +
                prettyOperator(token.value) +
                " (precedence " +
                incoming.prec +
                "), so it is shunted first.";
            } else if (incoming.assoc === "left") {
              why =
                prettyOperator(popped.value) +
                " and " +
                prettyOperator(token.value) +
                " share precedence, and left-associative operators leave the siding first.";
            }
          }
          snap("pop-op", why, token);
        }
        stack.push(token);
        const waitName =
          token.value === "u-"
            ? "Unary minus"
            : token.value === "u+"
              ? "Unary plus"
              : prettyOperator(token.value);
        snap("push-op", waitName + " waits on the siding.", token);
      }
    }

    while (stack.length) {
      const top = stack.pop();
      if (top.type === "lparen" || top.type === "rparen") {
        return fail("Missing a closing parenthesis", top.index, source);
      }
      output.push(top);
      snap("flush", "End of input: " + tokenLabel(top) + " leaves the siding onto the output.", top);
    }

    snap("done", "Infix has been shunted into postfix: " + formatTokens(output) + ".", null);
    return { ok: true, postfix: output.map(cloneToken), steps: steps };
  }

  function numericValue(token) {
    if (token.type === "number") {
      return token.value;
    }
    if (token.type === "constant") {
      return token.number;
    }
    return null;
  }

  function evaluatePostfix(postfix, options) {
    const angleMode = options && options.angleMode === "radians" ? "radians" : "degrees";
    const unread = postfix.map(cloneToken);
    const stack = [];
    const steps = [];

    function snap(kind, message, token, result) {
      steps.push({
        phase: "evaluate",
        kind: kind,
        message: message,
        token: token ? cloneToken(token) : null,
        valueStack: stack.slice(),
        unread: unread.map(cloneToken),
        result: result == null ? null : result,
      });
    }

    snap("start", "Evaluate the postfix on a value stack, left to right.", null, null);

    while (unread.length) {
      const token = unread.shift();
      const asNumber = numericValue(token);
      if (asNumber !== null) {
        stack.push(asNumber);
        snap("push", "Push " + formatNumber(asNumber) + " onto the value stack.", token, null);
        continue;
      }

      if (token.type === "operator") {
        const info = OPERATORS[token.value];
        if (!info) {
          return {
            ok: false,
            error: { message: "Unknown operator", index: token.index || 0, source: "" },
            steps: steps,
          };
        }
        if (stack.length < info.arity) {
          return {
            ok: false,
            error: {
              message: "Not enough values for " + tokenLabel(token),
              index: token.index || 0,
              source: "",
            },
            steps: steps,
          };
        }
        if (info.arity === 1) {
          const a = stack.pop();
          const value = token.value === "u-" ? -a : a;
          stack.push(value);
          snap(
            "apply",
            "Pop " +
              formatNumber(a) +
              ", apply " +
              tokenLabel(token) +
              ", push " +
              formatNumber(value) +
              ".",
            token,
            null
          );
        } else {
          const b = stack.pop();
          const a = stack.pop();
          const applied = applyBinary(token.value, a, b);
          if (applied && typeof applied === "object" && applied.error) {
            snap("error", applied.error + ".", token, null);
            return {
              ok: false,
              error: { message: applied.error, index: token.index || 0, source: "" },
              steps: steps,
            };
          }
          if (!Number.isFinite(applied)) {
            const message = "Result is not a finite number";
            snap("error", message + ".", token, null);
            return {
              ok: false,
              error: { message: message, index: token.index || 0, source: "" },
              steps: steps,
            };
          }
          stack.push(applied);
          snap(
            "apply",
            "Pop " +
              formatNumber(b) +
              " and " +
              formatNumber(a) +
              ", compute " +
              formatNumber(a) +
              " " +
              prettyOperator(token.value) +
              " " +
              formatNumber(b) +
              " = " +
              formatNumber(applied) +
              ", push " +
              formatNumber(applied) +
              ".",
            token,
            null
          );
        }
        continue;
      }

      if (token.type === "function") {
        if (stack.length < 1) {
          return {
            ok: false,
            error: {
              message: "Not enough values for " + token.value,
              index: token.index || 0,
              source: "",
            },
            steps: steps,
          };
        }
        const a = stack.pop();
        const applied = applyFunction(token.value, a, angleMode);
        if (applied && typeof applied === "object" && applied.error) {
          snap("error", applied.error + ".", token, null);
          return {
            ok: false,
            error: { message: applied.error, index: token.index || 0, source: "" },
            steps: steps,
          };
        }
        if (!Number.isFinite(applied)) {
          const message = "Result is not a finite number";
          snap("error", message + ".", token, null);
          return {
            ok: false,
            error: { message: message, index: token.index || 0, source: "" },
            steps: steps,
          };
        }
        stack.push(applied);
        snap(
          "apply",
          "Pop " +
            formatNumber(a) +
            ", compute " +
            token.value +
            "(" +
            formatNumber(a) +
            ") = " +
            formatNumber(applied) +
            ", push " +
            formatNumber(applied) +
            ".",
          token,
          null
        );
      }
    }

    if (stack.length !== 1) {
      const message = "Invalid expression: leftover values on the stack";
      snap("error", message + ".", null, null);
      return {
        ok: false,
        error: { message: message, index: 0, source: "" },
        steps: steps,
      };
    }

    const result = stack[0];
    snap("done", "The stack holds the result: " + formatNumber(result) + ".", null, result);
    return { ok: true, value: result, steps: steps };
  }

  function normalizeConfig(input) {
    const raw = input && typeof input === "object" ? input : {};
    const angleMode = ANGLE_MODES.some((item) => item.id === raw.angleMode)
      ? raw.angleMode
      : DEFAULT_CONFIG.angleMode;
    const expression =
      typeof raw.expression === "string" && raw.expression.trim()
        ? raw.expression
        : DEFAULT_CONFIG.expression;
    return { angleMode: angleMode, expression: expression };
  }

  function parse(source, options) {
    const config = normalizeConfig(options);
    const tokenized = tokenize(source);
    if (!tokenized.ok) {
      return tokenized;
    }
    const converted = infixToPostfix(tokenized.tokens, tokenized.source);
    if (!converted.ok) {
      return converted;
    }
    const evaluated = evaluatePostfix(converted.postfix, config);
    const steps = converted.steps.concat(evaluated.steps);
    if (!evaluated.ok) {
      return {
        ok: false,
        error: evaluated.error,
        tokens: tokenized.tokens,
        postfix: converted.postfix,
        steps: steps,
        convertSteps: converted.steps,
        evaluateSteps: evaluated.steps,
      };
    }
    return {
      ok: true,
      tokens: tokenized.tokens,
      postfix: converted.postfix,
      value: evaluated.value,
      steps: steps,
      convertSteps: converted.steps,
      evaluateSteps: evaluated.steps,
      angleMode: config.angleMode,
    };
  }

  function convert(source) {
    const tokenized = tokenize(source);
    if (!tokenized.ok) {
      return tokenized;
    }
    const converted = infixToPostfix(tokenized.tokens, tokenized.source);
    if (!converted.ok) {
      return converted;
    }
    return {
      ok: true,
      tokens: tokenized.tokens,
      postfix: converted.postfix,
      steps: converted.steps,
    };
  }

  function evaluate(source, options) {
    const parsed = parse(source, options);
    if (!parsed.ok) {
      return parsed;
    }
    return { ok: true, value: parsed.value, postfix: parsed.postfix };
  }

  function caretLine(source, index) {
    const text = String(source || "");
    const at = Math.max(0, Math.min(index || 0, text.length));
    return text + "\n" + " ".repeat(at) + "^";
  }

  return {
    OPERATORS: OPERATORS,
    FUNCTIONS: FUNCTIONS,
    CONSTANTS: CONSTANTS,
    ANGLE_MODES: ANGLE_MODES,
    EXAMPLES: EXAMPLES,
    DEFAULT_CONFIG: DEFAULT_CONFIG,
    tokenize: tokenize,
    convert: convert,
    evaluate: evaluate,
    parse: parse,
    infixToPostfix: infixToPostfix,
    evaluatePostfix: evaluatePostfix,
    formatNumber: formatNumber,
    formatTokens: formatTokens,
    tokenLabel: tokenLabel,
    normalizeConfig: normalizeConfig,
    caretLine: caretLine,
  };
});
