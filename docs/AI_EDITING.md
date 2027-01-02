# Editor plugins

## Add a menu command

In the React workspace, pass `menus` to `TufteEditor`. This example adds **Tools → Count selection** to the toolbar.

```tsx
import {TufteEditor, type TufteEditorProps} from '@lexical-tufte/editor-react';
import {$getSelection} from 'lexical';

export function Editor(props: TufteEditorProps) {
  return <TufteEditor {...props} menus={[...(props.menus ?? []), {
    id: 'tools',
    label: 'Tools',
    items: [{
      id: 'count',
      label: 'Count selection',
      run(editor) {
        const text = editor.getEditorState().read(
          () => $getSelection()?.getTextContent() ?? ''
        );
        window.alert(String([...text].length));
      },
    }],
  }]} />;
}
```

Use `Editor` in place of `TufteEditor` with the same props. Select **hello**, then choose **Tools → Count selection**. You should see **5**.

## Try AI editing without an API key

1. Run `pnpm dev:editor` from the repository root and open `/ai.html` on the local server.
2. Click **+ AI request**, type `Make it shorter`, then click **Send to AI**.
3. Choose **Approve** to update the paragraph or **Reject** to keep the original.

The [demo](../examples/editor/src/aiDemo.tsx) uses a fixed reply. Refresh to reset it.

[Full guide in Korean](AI_EDITING.ko.md)
