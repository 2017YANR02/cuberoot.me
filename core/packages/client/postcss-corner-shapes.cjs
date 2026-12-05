// Keep intentional circles and inherited paint layers in the radius declaration's
// own cascade (including media queries, pseudo-elements and Tailwind utilities).
module.exports = () => ({
  postcssPlugin: 'site-corner-shapes',
  OnceExit(root) {
    root.walkRules(rule => {
      const radii = rule.nodes.filter(node => node.prop === 'border-radius');
      if (!radii.length || rule.nodes.some(node => node.prop === 'corner-shape')) return;
      const width = rule.nodes.findLast(node => node.prop === 'width')?.value;
      const height = rule.nodes.findLast(node => node.prop === 'height')?.value;
      for (const radius of radii) {
        const value = radius.value.trim();
        const full = /^(?:50%|100%|calc\(infinity\s*\*\s*1px\))$/i.test(value);
        // Some existing dots and avatars use an oversized radius on a fixed square.
        const circle = width === height && /^\d*\.?\d+(px|rem|em)$/.test(width ?? '') && /^9{3,}px$/.test(value);
        let shape = 'var(--lg-corner-shape, round)';
        if (full || circle) shape = 'round';
        else if (value === 'inherit') shape = 'inherit';
        radius.cloneAfter({ prop: 'corner-shape', value: shape });
      }
    });
  },
});
module.exports.postcss = true;
