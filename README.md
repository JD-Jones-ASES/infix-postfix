# The Shunting Yard

A small, dependency-free infix-to-postfix visualizer in the browser. Type an expression, then step through Dijkstra's shunting-yard algorithm and the stack evaluation that follows.

This is a rebuild of an older single-page prototype. The concept is the same; the implementation has shared parser logic, keyboard-friendly controls, and no third-party services.

## Try it

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

1. Enter an expression such as `3 + 4 * 2`, or pick an example.
2. Parse. Conversion shows the input track, the operator siding, and the output track.
3. Step, play, or finish. After the postfix is ready, the same controls evaluate it on a value stack.
4. Escape or **Reset** returns to the input.

Last-used expression and angle mode stay in `localStorage` on that browser. Nothing is sent anywhere.

## What it handles

- `+`, `−`, `×`, `÷`, `%`, `^` (right-associative)
- Parentheses and implicit multiplication: `2(3+4)`, `2π`
- Unary minus: `-2 ^ 2` is `−4`, written `neg` in the postfix stream
- Functions: `sqrt`, `abs`, `ln`, `log`, `exp`, `sin`, `cos`, `tan`, `floor`, `ceil`
- Constants: `π` / `pi`, `e`
- Degrees or radians for the trig functions

## Files

```
index.html      Input, conversion yard, and evaluation views
app.js          UI and step playback
math.js         Tokenizing, shunting yard, and evaluation
styles.css      Layout and rail-yard theme
favicon.svg     App icon
test/           Node tests for math.js
```

## Tests

Node 18+ is enough. No install step.

```bash
npm test
```

## License

MIT License. Copyright (c) 2025-2026 JD Jones. See [LICENSE](LICENSE).
