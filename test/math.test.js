const test = require("node:test");
const assert = require("node:assert/strict");
const math = require("../math.js");

function labels(result) {
  assert.equal(result.ok, true, result.error && result.error.message);
  return math.formatTokens(result.postfix);
}

function valueOf(source, options) {
  const result = math.evaluate(source, options);
  assert.equal(result.ok, true, result.error && result.error.message);
  return result.value;
}

test("normalizeConfig fills defaults and drops unknown angle mode", () => {
  assert.deepEqual(math.normalizeConfig(null), {
    angleMode: "degrees",
    expression: "3 + 4 * 2",
  });
  assert.deepEqual(math.normalizeConfig({ angleMode: "gradians", expression: "  " }), {
    angleMode: "degrees",
    expression: "3 + 4 * 2",
  });
  assert.deepEqual(math.normalizeConfig({ angleMode: "radians", expression: "2π" }), {
    angleMode: "radians",
    expression: "2π",
  });
});

test("tokenize reads numbers, operators, and parentheses", () => {
  const result = math.tokenize("3 + 4 * 2");
  assert.equal(result.ok, true);
  assert.deepEqual(
    result.tokens.map((token) => [token.type, token.value || token.text]),
    [
      ["number", 3],
      ["operator", "+"],
      ["number", 4],
      ["operator", "*"],
      ["number", 2],
    ]
  );
});

test("tokenize accepts decimals, unicode operators, and **", () => {
  const result = math.tokenize(".5 × 2 ÷ 1 − 0.25 ** 1");
  assert.equal(result.ok, true, result.error && result.error.message);
  assert.equal(math.formatTokens(result.tokens), "0.5 × 2 ÷ 1 − 0.25 ^ 1");
});

test("unary minus at the start, after operators, and after parentheses", () => {
  const start = math.tokenize("-5 + 3");
  assert.equal(start.ok, true);
  assert.equal(start.tokens[0].value, "u-");
  assert.equal(start.tokens[2].value, "+");

  const afterOp = math.tokenize("2 * -3");
  assert.equal(afterOp.ok, true);
  assert.equal(afterOp.tokens[2].value, "u-");

  const afterParen = math.tokenize("(-4)");
  assert.equal(afterParen.ok, true);
  assert.equal(afterParen.tokens[1].value, "u-");
});

test("implicit multiplication for juxtaposition", () => {
  const cases = [
    ["2(3+4)", "2 × ( 3 + 4 )"],
    ["(1+2)(3-4)", "( 1 + 2 ) × ( 3 − 4 )"],
    ["2π", "2 × π"],
    ["π2", "π × 2"],
    ["2sqrt(4)", "2 × sqrt ( 4 )"],
    ["2 3", "2 × 3"],
  ];
  for (const [source, expected] of cases) {
    const result = math.tokenize(source);
    assert.equal(result.ok, true, source + ": " + (result.error && result.error.message));
    assert.equal(math.formatTokens(result.tokens), expected, source);
  }
});

test("infix to postfix follows precedence and associativity", () => {
  assert.equal(labels(math.convert("3 + 4 * 2")), "3 4 2 × +");
  assert.equal(labels(math.convert("(3 + 4) * 2")), "3 4 + 2 ×");
  assert.equal(labels(math.convert("2 ^ 3 ^ 2")), "2 3 2 ^ ^");
  assert.equal(labels(math.convert("8 / 2 / 2")), "8 2 ÷ 2 ÷");
  assert.equal(labels(math.convert("5 - 3 - 1")), "5 3 − 1 −");
});

test("unary minus binds looser than exponentiation and tighter than multiplication", () => {
  assert.equal(labels(math.convert("-2 ^ 2")), "2 2 ^ neg");
  assert.equal(valueOf("-2 ^ 2"), -4);
  assert.equal(valueOf("2 * -3"), -6);
  assert.equal(valueOf("2 ^ -3"), 0.125);
  assert.equal(valueOf("--3"), 3);
});

test("functions and constants convert and evaluate", () => {
  assert.equal(labels(math.convert("sqrt(16) / 2")), "16 sqrt 2 ÷");
  assert.equal(valueOf("sqrt(16) / 2"), 2);
  assert.equal(valueOf("sqrt(9) + 7"), 10);
  assert.equal(valueOf("√(16)"), 4);
  assert.equal(valueOf("abs(-5)"), 5);
  assert.equal(valueOf("ln(e)"), 1);
  assert.ok(Math.abs(valueOf("2π") - 2 * Math.PI) < 1e-12);
  assert.equal(valueOf("2(3+4)"), 14);
});

test("trig uses the selected angle mode", () => {
  assert.ok(Math.abs(valueOf("sin(90)", { angleMode: "degrees" }) - 1) < 1e-12);
  assert.ok(Math.abs(valueOf("cos(180)", { angleMode: "degrees" }) + 1) < 1e-12);
  assert.ok(Math.abs(valueOf("sin(0)", { angleMode: "radians" })) < 1e-12);
  assert.ok(Math.abs(valueOf("cos(0)", { angleMode: "radians" }) - 1) < 1e-12);
});

test("evaluate matches standard arithmetic", () => {
  assert.equal(valueOf("3 + 4 * 2"), 11);
  assert.equal(valueOf("(3 + 4) * 2"), 14);
  assert.equal(valueOf("2 ^ 3 ^ 2"), 512);
  assert.equal(valueOf("(1 + 2)(3 - 4)"), -3);
  assert.equal(valueOf("10 % 4"), 2);
  assert.equal(valueOf("floor(3.7) + ceil(1.1)"), 5);
});

test("parse builds conversion and evaluation steps", () => {
  const parsed = math.parse("3 + 4 * 2");
  assert.equal(parsed.ok, true);
  assert.equal(parsed.value, 11);
  assert.equal(parsed.convertSteps[0].kind, "start");
  assert.equal(parsed.convertSteps[parsed.convertSteps.length - 1].kind, "done");
  assert.equal(parsed.evaluateSteps[0].kind, "start");
  assert.equal(parsed.evaluateSteps[parsed.evaluateSteps.length - 1].kind, "done");
  assert.equal(parsed.evaluateSteps[parsed.evaluateSteps.length - 1].result, 11);
  assert.ok(parsed.steps.length === parsed.convertSteps.length + parsed.evaluateSteps.length);
});

test("formatNumber trims binary dust and formats extremes", () => {
  assert.equal(math.formatNumber(0.1 + 0.2), "0.3");
  assert.equal(math.formatNumber(-0), "0");
  assert.equal(math.formatNumber(Infinity), "∞");
  assert.equal(math.formatNumber(-Infinity), "−∞");
});

test("errors point at the problem", () => {
  const unknown = math.tokenize("3 + foo");
  assert.equal(unknown.ok, false);
  assert.match(unknown.error.message, /Unknown name/);

  const parens = math.tokenize("(3 + 4");
  assert.equal(parens.ok, false);
  assert.match(parens.error.message, /closing parenthesis/);

  const empty = math.tokenize("()");
  assert.equal(empty.ok, false);
  assert.match(empty.error.message, /Empty parentheses/);

  const fn = math.tokenize("sqrt 16");
  assert.equal(fn.ok, false);
  assert.match(fn.error.message, /parentheses/);

  const start = math.tokenize("* 3");
  assert.equal(start.ok, false);
  assert.match(start.error.message, /cannot start/);

  const blank = math.tokenize("   ");
  assert.equal(blank.ok, false);
  assert.match(blank.error.message, /Enter an expression/);
});

test("evaluation errors include division by zero and domain errors", () => {
  const zero = math.parse("1 / 0");
  assert.equal(zero.ok, false);
  assert.match(zero.error.message, /Division by zero/);
  assert.ok(zero.postfix);

  const root = math.parse("sqrt(-1)");
  assert.equal(root.ok, false);
  assert.match(root.error.message, /negative/);

  const log = math.parse("ln(0)");
  assert.equal(log.ok, false);
  assert.match(log.error.message, /positive/);
});

test("caretLine marks the error index", () => {
  assert.equal(math.caretLine("3 + * 4", 4), "3 + * 4\n    ^");
});

test("every bundled example parses to a finite number", () => {
  for (const example of math.EXAMPLES) {
    const parsed = math.parse(example.source);
    assert.equal(parsed.ok, true, example.source + ": " + (parsed.error && parsed.error.message));
    assert.equal(typeof parsed.value, "number");
    assert.equal(Number.isFinite(parsed.value), true);
  }
});
