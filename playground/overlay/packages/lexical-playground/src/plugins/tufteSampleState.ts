import {serializeRuntimeEditorState} from '@lexical-tufte/lexical';
import {
  headingTextRuns,
  type HeadingCodeRange,
  type TufteDocument,
} from '@lexical-tufte/document';
import {IS_CODE} from 'lexical';
import tufteSample from './tufte-sample.json';

import type {DocumentHeadingKind} from '../nodes/DocumentHeadingNode';

function documentHeading(
  kind: DocumentHeadingKind,
  text: string,
  code?: HeadingCodeRange[],
  id?: string,
) {
  return {
    children: headingTextRuns(text, code).map(run => ({
      detail: 0,
      format: run.code ? IS_CODE : 0,
      mode: 'normal',
      style: '',
      text: run.text,
      type: 'text',
      version: 1,
    })),
    direction: null,
    format: '',
    indent: 0,
    kind,
    type: 'document-heading',
    version: 1,
    ...(id ? {id} : {}),
  };
}

export const tufteSampleDocument = tufteSample as TufteDocument;

export function playgroundEditorState(document: TufteDocument): string {
  const {root} = document.lexicalState;
  return serializeRuntimeEditorState({
    root: {
      ...root,
      children: [
        documentHeading(
          'title',
          document.title,
          document.titleCode,
          document.titleId,
        ),
        ...(document.subtitle === undefined
          ? []
          : [
              documentHeading(
                'subtitle',
                document.subtitle,
                document.subtitleCode,
              ),
            ]),
        ...root.children,
      ],
    },
  });
}

export const tufteSampleEditorState =
  playgroundEditorState(tufteSampleDocument);
