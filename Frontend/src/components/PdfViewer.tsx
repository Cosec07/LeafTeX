import { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import "pdfjs-dist/build/pdf.worker.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.mjs",
  import.meta.url
).toString();

export default function PdfViewer({ pdfData }: { pdfData: Uint8Array | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [scale, setScale] = useState(1.2);

  // Load + render PDF page
  useEffect(() => {
    if (!pdfData) return;

    const renderPDF = async () => {
      const loadingTask = pdfjsLib.getDocument({ data: pdfData });
      const pdf = await loadingTask.promise;

      setNumPages(pdf.numPages);

      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale });


      const canvas = canvasRef.current;
      if (!canvas) return;

      const context = canvas.getContext("2d")!;
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({
        canvasContext: context,
        viewport,
        canvas,
      }).promise;

    };

    renderPDF();
  }, [pdfData, pageNum, scale]);

  if (!pdfData) {
    return (
      <div className="w-full h-full flex items-center justify-center text-gray-400">
        No PDF loaded.
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-gray-900 text-gray-200">
      {/* Toolbar */}
      <div className="flex items-center gap-3 p-2 bg-gray-800 border-b border-gray-700 text-sm">
        <button
          onClick={() => setScale(scale + 0.2)}
          className="px-2 py-1 bg-gray-700 rounded hover:bg-gray-600"
        >
          Zoom +
        </button>
        <button
          onClick={() => setScale(Math.max(0.4, scale - 0.2))}
          className="px-2 py-1 bg-gray-700 rounded hover:bg-gray-600"
        >
          Zoom -
        </button>

        <span className="ml-4">
          Page {pageNum} / {numPages}
        </span>

        <button
          onClick={() => setPageNum(Math.max(1, pageNum - 1))}
          disabled={pageNum === 1}
          className="ml-4 px-2 py-1 bg-gray-700 rounded hover:bg-gray-600 disabled:opacity-30"
        >
          Prev
        </button>

        <button
          onClick={() => setPageNum((numPages && pageNum < numPages) ? pageNum + 1 : pageNum)}
          disabled={numPages !== null && pageNum === numPages}
          className="px-2 py-1 bg-gray-700 rounded hover:bg-gray-600 disabled:opacity-30"
        >
          Next
        </button>
      </div>

      {/* PDF Canvas */}
      <div className="flex-1 overflow-auto flex justify-center p-4">
        <canvas ref={canvasRef} style={{ background: "#1f2937" }} />
      </div>
    </div>
  );
}
