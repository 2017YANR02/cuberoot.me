// Expose only Glisse's static paint to existing surfaces. Importing the full
// component rules here would also move, resize and clip the host elements.
const { readFileSync } = require('node:fs');
const { createRequire } = require('node:module');

module.exports = () => ({
  postcssPlugin: 'site-glisse-frost',
  OnceExit(root, { postcss, result }) {
    let sheet;
    // Tailwind expands @apply first. A declaration survives utility expansion.
    root.walkDecls('--site-glisse-frost', rule => {
      if (!sheet) {
        // Resolve the same Glisse instance that supplies the React controls.
        const app = createRequire(require.resolve('@cuberoot/app-ui/appearance.css'));
        const controls = createRequire(app.resolve('@app-foundation/ui-controls/glisse'));
        const file = controls.resolve('glisse/styles.css');
        result.messages.push({ type: 'dependency', plugin: 'site-glisse-frost', file });
        sheet = postcss.parse(readFileSync(file, 'utf8'), { from: file });
      }
      const surface = {
        regular: '.lg-glass[data-variant="regular"]',
        menu: '.lg-menu-surface.lg-glass',
        dialog: '.lg-dialog-card.lg-glass',
      }[rule.value];
      const get = (selector, prop) => {
        const value = sheet.nodes.find(node => node.selector === selector)?.nodes.find(node => node.prop === prop)?.value;
        if (!value) throw rule.error(`Missing Glisse declaration: ${selector} / ${prop}`);
        return value;
      };
      // Resolve the variant locally without leaking --lg-blur to nested controls.
      const filter = get('.lg-glass', 'backdrop-filter')
        .replace(/var\(--lg-blur[^)]*\)/g, get(surface, '--lg-blur'))
        .replace('var(--lg-filter, var(--lg-finish))', get('.lg-glass', '--lg-finish'));
      if (/--lg-(blur|filter|finish)/.test(filter)) throw rule.error('Unexpected Glisse filter');
      rule.replaceWith(
        postcss.decl({ prop: '--af-glass-frost', value: filter }),
        postcss.decl({ prop: '--site-frost-tint', value: get('.lg-glass', 'background-color') }),
        postcss.decl({ prop: '--site-frost-shadow', value: get(rule.value === 'regular' ? '.lg-glass' : surface, 'box-shadow') }),
      );
    });
  },
});
module.exports.postcss = true;
