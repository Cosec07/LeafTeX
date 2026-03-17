import { useRef } from 'react';
import type { editor as MonacoEditor } from 'monaco-editor';

export function useEditorInsertion() {
  const editorRef = useRef<MonacoEditor.IStandaloneCodeEditor | null>(null);

  const setEditorInstance = (editor: MonacoEditor.IStandaloneCodeEditor | null) => {
    editorRef.current = editor;
  };

  const insertCode = (code: string) => {
    const editor = editorRef.current;
    if (!editor) return;

    const selection = editor.getSelection();
    const model = editor.getModel();
    if (!model) return;

    // Case 1: Empty editor - insert at beginning
    if (model.getValue().trim() === '') {
      editor.setValue(code);
      return;
    }

    // Case 2: Text selected - replace selection
    if (selection && !selection.isEmpty()) {
      editor.executeEdits('ai-insert', [{
        range: selection,
        text: code,
      }]);
      return;
    }

    // Case 3: Insert at cursor position
    const position = editor.getPosition();
    if (position) {
      editor.executeEdits('ai-insert', [{
        range: {
          startLineNumber: position.lineNumber,
          startColumn: position.column,
          endLineNumber: position.lineNumber,
          endColumn: position.column,
        },
        text: code,
      }]);
    }
  };

  return { setEditorInstance, insertCode };
}
