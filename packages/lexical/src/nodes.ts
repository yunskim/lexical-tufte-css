import {HeadingNode,QuoteNode} from '@lexical/rich-text';
import {TufteHeadingNode} from './TufteHeadingNode.js';
import {TufteParagraphNode,TufteQuoteNode} from './TufteBlockNodes.js';
import {canonicalBlockType} from './blockSerialization.js';
import {ListNode,ListItemNode} from '@lexical/list';
import {LinkNode} from '@lexical/link';
import {HostLinkNode} from './HostLinkNode.js';
import {TableNode,TableRowNode,TableCellNode} from '@lexical/table';
import {TufteCodeHighlightNode} from './CodeHighlightNode.js';
import {HorizontalRuleNode} from '@lexical/react/LexicalHorizontalRuleNode';
import {SectionNode,FigureNode,CaptionNode,TableLayoutNode} from './LayoutNodes.js';
import {SidenoteNode} from './SidenoteNode.js';
import {MarginnoteNode} from './MarginnoteNode.js';
import {InlineImageNode} from './InlineImageNode.js';
import {TufteSpanNode} from './TufteSpanNode.js';
import {DefinitionListNode,DefinitionTermNode,DefinitionDescriptionNode} from './DefinitionListNodes.js';
import {EpigraphNode,AttributionNode,CiteNode} from './QuotationNodes.js';
import {SectionFooterNode} from './SectionFooterNode.js';
import {FullwidthNode} from './FullwidthNode.js';
import {TufteCodeNode} from './CodeBlockNode.js';
import {ImageQuiltNode} from './ImageQuiltNode.js';
import {VideoNode} from './VideoNode.js';
import {EmbedNode} from './EmbedNode.js';
/** Full document-schema registry. Registration does not imply renderer/UI support. */
export const TUFTE_NODE_CLASSES=Object.freeze([
 SectionNode,SidenoteNode,MarginnoteNode,InlineImageNode,TufteSpanNode,FigureNode,CaptionNode,TableLayoutNode,
 HeadingNode,TufteHeadingNode,QuoteNode,TufteParagraphNode,TufteQuoteNode,ListNode,ListItemNode,LinkNode,HostLinkNode,TableNode,TableRowNode,TableCellNode,
 HorizontalRuleNode,DefinitionListNode,DefinitionTermNode,DefinitionDescriptionNode,
 EpigraphNode,AttributionNode,CiteNode,SectionFooterNode,FullwidthNode,TufteCodeNode,ImageQuiltNode,EmbedNode,VideoNode,TufteCodeHighlightNode,
]);
// Metadata-bearing blocks have distinct runtime types. Plain blocks retain the
// core factories; the explicit document boundary preserves the canonical wire.
export const TUFTE_NODES=TUFTE_NODE_CLASSES;
export const TUFTE_NODE_TYPES=Object.freeze([...new Set(['root','paragraph','text','linebreak','tab',...TUFTE_NODE_CLASSES.map(Node=>canonicalBlockType(Node.getType()))])].sort());
export const TESTED_LEXICAL_VERSION='0.52.0' as const;
