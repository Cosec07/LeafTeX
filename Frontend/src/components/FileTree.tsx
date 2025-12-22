import { useState } from "react";

export interface FileNode {
  type: "file" | "folder";
  name: string;
  path: string;
  children?: FileNode[];
}

export default function FileTree({
  tree,
  onFileSelect,
  activePath
}: {
  tree: FileNode[];
  onFileSelect: (path: string) => void;
  activePath: string;
}) {
  return (
    <div style={{ padding: "10px" }}>
      {tree.map((node) => (
        <TreeNode
          key={node.path}
          node={node}
          onFileSelect={onFileSelect}
          activePath={activePath}
        />
      ))}
    </div>
  );
}

function TreeNode({
  node,
  onFileSelect,
  activePath
}: {
  node: FileNode;
  onFileSelect: (path: string) => void;
  activePath: string;
}) {
  const [open, setOpen] = useState(true);

  if (node.type === "folder") {
    return (
      <div style={{ marginLeft: "5px" }}>
        <div
          onClick={() => setOpen(!open)}
          style={{
            cursor: "pointer",
            color: "#ccc",
            userSelect: "none"
          }}
        >
          {open ? "📂" : "📁"} {node.name}
        </div>

        {open &&
          node.children?.map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              onFileSelect={onFileSelect}
              activePath={activePath}
            />
          ))}
      </div>
    );
  }

  const isActive = activePath === node.path;

  return (
    <div
      onClick={() => onFileSelect(node.path)}
      style={{
        marginLeft: "25px",
        cursor: "pointer",
        color: isActive ? "#4FC3F7" : "#eee",
        fontWeight: isActive ? "bold" : "normal"
      }}
    >
      📄 {node.name}
    </div>
  );
}
