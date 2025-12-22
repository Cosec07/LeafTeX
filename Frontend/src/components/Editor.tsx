import Editor from "@monaco-editor/react";

export default function TextEditor({
  content,
  onChange
}: {
  content: string;
  onChange: (value: string) => void;
}) {
  return (
    <Editor
      height="100%"
      defaultLanguage="latex"
      value={content}
      onChange={(val) => onChange(val ?? "")}
      theme="vs-dark"
      options={{
        fontSize: 14,
        minimap: { enabled: false },
        automaticLayout: true
      }}
    />
  );
}
