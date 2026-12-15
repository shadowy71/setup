// Build the reference Tailwind sheet separately so its utility names and tokens
// do not alter Campus+ screens. Re-run after changing the showcase classes.
const fs = require('node:fs');
const path = require('node:path');
const postcss = require('postcss');
const tailwind = require('@tailwindcss/postcss');
const base = __dirname;
const input = fs.readFileSync(path.join(base, 'reference.css'), 'utf8')
  .replace('@import "tailwindcss";', '@import "tailwindcss" source(none);\n@source "../../../components/public-landing";');
postcss([tailwind()]).process(input, { from: path.join(base, 'reference.css') }).then((result) => {
  const root = postcss.parse(result.css);
  // Unwrap cascade layers so scoped reference styles beat the host's unlayered
  // shared styles. Keep animation keyframes untouched.
  root.walkAtRules('layer', (rule) => {
    if (rule.nodes) rule.replaceWith(...rule.nodes);
    else rule.remove();
  });
  // Generic animation names in the reference must not replace app keyframes.
  const animations = new Map();
  root.walkAtRules((rule) => {
    if (/keyframes$/i.test(rule.name)) {
      animations.set(rule.params, `landing-${rule.params}`);
      rule.params = `landing-${rule.params}`;
    }
  });
  root.walkDecls(/^(animation|animation-name)$/, (decl) => {
    for (const [name, replacement] of animations) {
      decl.value = decl.value.replace(new RegExp(`(?<![\\w-])${name}(?![\\w-])`, 'g'), replacement);
    }
  });
  root.walkRules((rule) => {
    for (let parent = rule.parent; parent; parent = parent.parent) {
      if (parent.type === 'atrule' && /keyframes$/i.test(parent.name)) return;
    }
    rule.selectors = rule.selectors.map((selector) => {
      if (/^(html|body|:root|:host|\[data-platform\])$/.test(selector.trim())) return '[data-platform]';
      return `[data-platform] ${selector}`;
    });
  });
  const header = '/* Generated from scripts/dev/landing/reference.css; run node scripts/dev/landing/build-css.cjs. */\n';
  fs.writeFileSync(path.join(base, '../../../app/styles/public-landing.generated.css'), header + root.toString().trimEnd() + '\n');
}).catch((error) => { console.error(error); process.exitCode = 1; });
