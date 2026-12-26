import {$isLinkNode, type LinkNode} from '@lexical/link';
import {$getRoot, $isElementNode, type LexicalNode} from 'lexical';

import {TufteHeadingNode} from './TufteHeadingNode.js';

function walk(node: LexicalNode, visit: (node: LexicalNode) => void): void {
  visit(node);
  if ($isElementNode(node)) {
    for (const child of node.getChildren()) walk(child, visit);
  }
}

/** Assign unique anchors to a copied fragment and update its internal links. */
export function $reidentifyPastedHeadingAnchors(
  nodes: readonly LexicalNode[],
): void {
  const anchors = new Set<string>();
  walk($getRoot(), (node) => {
    const id = node instanceof TufteHeadingNode ? node.getId() : undefined;
    if (id) anchors.add(id);
  });

  const links: LinkNode[] = [];
  const replacements = new Map<string, string>();
  for (const block of nodes) {
    walk(block, (node) => {
      if ($isLinkNode(node)) links.push(node);
      if (!(node instanceof TufteHeadingNode)) return;
      const id = node.getId();
      if (!id) return;
      if (!anchors.has(id)) {
        anchors.add(id);
        replacements.set(id, id);
        return;
      }
      let replacement: string;
      do replacement = 'heading-' + crypto.randomUUID();
      while (anchors.has(replacement));
      node.setId(replacement);
      anchors.add(replacement);
      if (!replacements.has(id)) replacements.set(id, replacement);
    });
  }
  for (const link of links) {
    const url = link.getURL();
    const replacement = url.startsWith('#')
      ? replacements.get(url.slice(1))
      : undefined;
    if (replacement && url !== '#' + replacement)
      link.setURL('#' + replacement);
  }
}
