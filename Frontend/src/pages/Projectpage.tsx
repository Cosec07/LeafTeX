import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";

import {
  Panel,
  PanelGroup,
  PanelResizeHandle,
} from "react-resizable-panels";

import {
  Play,
  FileText,
  Save,
  Loader2,
  CheckCircle2,
  X,
  Menu,
  Sparkles,
} from "lucide-react";

import FileTree, { FileNode } from "../components/FileTree";
import TextEditor from "../components/Editor";
import PdfViewer from "../components/PdfViewer";
import AiModal from "../components/AiModal";
import { useEditorInsertion } from "../hooks/useEditorInsertion";

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();

  const [tree, setTree] = useState<FileNode[]>([]);
  const [content, setContent] = useState("");
  const [currentPath, setCurrentPath] = useState("");
  const [saving, setSaving] = useState(false);
  const [openTabs, setOpenTabs] = useState<{ path: string; content: string }[]>([]);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [saveComplete, setSaveComplete] = useState(false);
  const [isCompiling, setIsCompiling] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const saveTimeout = useRef<number | null>(null);
  const { setEditorInstance, insertCode } = useEditorInsertion();

  const [pdfData, setPdfData] = useState<Uint8Array | null>(null);

  // Load file tree
  useEffect(() => {
    if (!id) return;

    fetch(`http://localhost:8086/projects/${id}/files`)
      .then((res) => res.json())
      .then((data) => setTree(data));
  }, [id]);

  // Load a file
  const loadFile = (path: string) => {
    if (!id) return;

    setActiveTab(path);
    setCurrentPath(path);

    const exists = openTabs.find((t) => t.path === path);
    if (exists) {
      setContent(exists.content);
      return;
    }

    fetch(`http://localhost:8086/projects/${id}/file?path=${path}`)
      .then((res) => res.json())
      .then((data) => {
        setOpenTabs((prev) => [...prev, { path, content: data.content }]);
        setContent(data.content);
      });
  };

  // Autosave
  const handleEdit = (value: string) => {
    setContent(value);

    setOpenTabs((tabs) =>
      tabs.map((tab) => (tab.path === currentPath ? { ...tab, content: value } : tab))
    );

    if (saveTimeout.current) {
      clearTimeout(saveTimeout.current);
    }

    saveTimeout.current = window.setTimeout(() => {
      if (!id) return;
      setSaving(true);

      fetch(`http://localhost:8086/projects/${id}/file?path=${currentPath}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: value }),
      }).then(() => {
        setSaving(false);
        setSaveComplete(true);
        setTimeout(() => setSaveComplete(false), 1200);
      });
    }, 1200);
  };

  // Compile PDF
  const compileProject = async () => {
    if (!id) return;
    setIsCompiling(true);

    try {
      const compileRes = await fetch("http://localhost:8086/api/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project: id }),
      });

      const compileJson = await compileRes.json();

      if (!compileJson.success) {
        console.error("Compile failed:", compileJson);
        setIsCompiling(false);
        return;
      }

      const pdfRes = await fetch(`http://localhost:8086/api/pdf/${id}`);
      const pdfBuffer = await pdfRes.arrayBuffer();

      setPdfData(new Uint8Array(pdfBuffer));
    } finally {
      setIsCompiling(false);
    }
  };

  // Handle editor mount for AI insertion
  const handleEditorMount = (editor: any) => {
    setEditorInstance(editor);
  };

  const SaveStatus = () => {
    if (saving) {
      return (
        <span className="flex items-center text-yellow-400">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving...
        </span>
      );
    }
    if (saveComplete) {
      return (
        <span className="flex items-center text-green-400">
          <CheckCircle2 className="mr-2 h-4 w-4" />
          Saved
        </span>
      );
    }
    return (
      <span className="flex items-center text-gray-400">
        <Save className="mr-2 h-4 w-4" />
        Auto-save
      </span>
    );
  };

  return (
    <div className="h-screen w-screen bg-gray-900 text-gray-200 flex flex-col select-none">

      {/* Top header */}
      <header className="h-10 bg-gray-800 border-b border-gray-700 flex items-center px-4 space-x-4">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1 rounded-md hover:bg-gray-700 transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="font-semibold text-lg">{id}</h1>
      </header>

      {/* Main layout */}
      <div className="flex-1 overflow-hidden">
        <PanelGroup direction="horizontal">

          {/* Sidebar */}
          {sidebarOpen && (
            <>
              <Panel
                defaultSize={20}
                minSize={15}
                collapsible
                className="bg-gray-800/60 flex flex-col overflow-y-auto"
              >
                <div className="p-4 border-b border-gray-700">
                  <h2 className="font-semibold text-sm">EXPLORER</h2>
                </div>

                <div className="p-2 flex-1">
                  <FileTree tree={tree} onFileSelect={loadFile} activePath={currentPath} />
                </div>
              </Panel>

              <PanelResizeHandle className="w-1 bg-gray-700/60 hover:bg-blue-600 transition-colors" />
            </>
          )}

          {/* Editor */}
          <Panel defaultSize={45} minSize={30} className="flex flex-col">

            {/* Tabs */}
            <div className="flex bg-gray-800 border-b border-gray-700">
              {openTabs.map((tab) => (
                <div
                  key={tab.path}
                  onClick={() => loadFile(tab.path)}
                  className={`flex items-center justify-between p-2 pl-4 cursor-pointer border-r border-gray-700 ${
                    tab.path === activeTab
                      ? "bg-gray-900 text-white"
                      : "bg-gray-800 text-gray-400 hover:bg-gray-700/50"
                  }`}
                >
                  <span className="flex items-center text-sm">
                    <FileText className="mr-2 h-4 w-4" />
                    {tab.path.split("/").pop()}
                  </span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenTabs((prev) => prev.filter((t) => t.path !== tab.path));
                    }}
                    className="ml-4 p-0.5 rounded-md hover:bg-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex-1 overflow-auto">
              {activeTab ? (
                <TextEditor content={content} onChange={handleEdit} onMount={handleEditorMount} />
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500">
                  Select a file to begin editing
                </div>
              )}
            </div>
          </Panel>

          <PanelResizeHandle className="w-1 bg-gray-700/60 hover:bg-blue-600 transition-colors" />

          {/* PDF Viewer */}
          <Panel defaultSize={35} minSize={25} className="flex flex-col bg-gray-900">

            {/* Toolbar */}
            <div className="flex items-center justify-between p-2 border-b border-gray-700 bg-gray-800 h-10">
              <div className="flex gap-2">
                <button
                  onClick={compileProject}
                  disabled={isCompiling}
                  className="flex items-center px-4 py-1.5 text-sm bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-40"
                >
                  {isCompiling ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="mr-2 h-4 w-4" />
                  )}
                  Compile
                </button>

                <button
                  onClick={() => setAiModalOpen(true)}
                  className="flex items-center px-4 py-1.5 text-sm bg-purple-600 text-white rounded hover:bg-purple-700"
                >
                  <Sparkles className="mr-2 h-4 w-4" />
                  AI Assistant
                </button>
              </div>

              <div className="text-sm"><SaveStatus /></div>
            </div>

            <div className="flex-1 overflow-hidden">
              <PdfViewer pdfData={pdfData} />
            </div>
          </Panel>
        </PanelGroup>
      </div>

      {/* AI Modal */}
      <AiModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onInsertCode={insertCode}
      />
    </div>
  );
}
