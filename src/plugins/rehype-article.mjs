// The layout supplies the article title. Older posts also use H1 for sections.
function visit(node) {
  if (node.tagName === 'h1') node.tagName = 'h2';
  if (node.tagName === 'img') {
    node.properties.loading ??= 'lazy';
    node.properties.decoding ??= 'async';
  }
  if (!node.children) return;
  for (const [index, child] of node.children.entries()) {
    visit(child);
    if (child.tagName === 'table') {
      node.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['scroll'], tabIndex: 0 },
        children: [child],
      };
    }
  }
}

export default function rehypeArticle() {
  return visit;
}
