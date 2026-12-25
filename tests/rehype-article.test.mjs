import assert from 'node:assert/strict';
import test from 'node:test';
import rehypeArticle from '../src/plugins/rehype-article.mjs';

test('reserves H1 for the title and makes wide article tables keyboard-scrollable', () => {
  const heading = { type: 'element', tagName: 'h1', properties: { id: 'example' }, children: [] };
  const table = { type: 'element', tagName: 'table', properties: {}, children: [] };
  const tree = { type: 'root', children: [heading, table] };
  rehypeArticle()(tree);
  assert.equal(heading.tagName, 'h2');
  assert.equal(heading.properties.id, 'example');
  assert.equal(tree.children[1].properties.tabIndex, 0);
  assert.equal(tree.children[1].children[0], table);
});
