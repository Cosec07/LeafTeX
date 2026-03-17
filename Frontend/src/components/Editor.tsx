import Editor, { OnMount } from "@monaco-editor/react";

export default function TextEditor({
  content,
  onChange,
  onMount
}: {
  content: string;
  onChange: (value: string) => void;
  onMount?: OnMount;
}) {
  return (
    <Editor
      height="100%"
      defaultLanguage="latex"
      value={content}
      onChange={(val) => onChange(val ?? "")}
      onMount={onMount}
      theme="vs-dark"
      options={{
        fontSize: 14,
        minimap: { enabled: false },
        automaticLayout: true
      }}
    />
  );
}
