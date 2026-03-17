import { useState, useRef, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Sparkles, Send, X, Loader2 } from 'lucide-react';
import { generateLatex, Message } from '../services/aiService';

interface AiModalProps {
  open: boolean;
  onClose: () => void;
  onInsertCode: (code: string) => void;
}

export default function AiModal({ open, onClose, onInsertCode }: AiModalProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentResponse, setCurrentResponse] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const accumulatedCode = useRef('');

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentResponse]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isGenerating) return;

    const userMessage: Message = { role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsGenerating(true);
    setCurrentResponse('');
    accumulatedCode.current = '';

    await generateLatex([...messages, userMessage], {
      onToken: (token) => {
        accumulatedCode.current += token;
        setCurrentResponse(accumulatedCode.current);
      },
      onComplete: () => {
        const assistantMessage: Message = {
          role: 'assistant',
          content: accumulatedCode.current
        };
        setMessages(prev => [...prev, assistantMessage]);
        setCurrentResponse('');
        setIsGenerating(false);
      },
      onError: (error) => {
        alert(`Error: ${error}`);
        setIsGenerating(false);
        setCurrentResponse('');
      },
    });
  };

  const handleInsert = () => {
    if (messages.length === 0) return;
    const lastAssistantMsg = [...messages]
      .reverse()
      .find(m => m.role === 'assistant');

    if (lastAssistantMsg) {
      onInsertCode(lastAssistantMsg.content);
      onClose();
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gray-800 rounded-lg shadow-2xl w-[90vw] max-w-4xl h-[80vh] flex flex-col z-50 border border-gray-700">

          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-700">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blue-400" />
              <Dialog.Title className="text-lg font-semibold text-white">
                AI LaTeX Assistant
              </Dialog.Title>
            </div>
            <Dialog.Close className="p-1 rounded-md hover:bg-gray-700 transition-colors">
              <X className="h-5 w-5 text-gray-400" />
            </Dialog.Close>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && !currentResponse && (
              <div className="text-center text-gray-400 mt-8">
                <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-semibold">Iterative LaTeX Document Builder</p>
                <p className="text-sm mt-2 mb-4">
                  Generate LaTeX code, then refine it through conversation
                </p>
                <div className="text-xs text-left max-w-md mx-auto bg-gray-900/50 rounded p-3 space-y-1">
                  <p>• "Create a research paper with abstract and 3 sections"</p>
                  <p>• "Add a bibliography section"</p>
                  <p>• "Remove the abstract and add an acknowledgments section"</p>
                  <p>• "Make it a two-column IEEE format"</p>
                </div>
              </div>
            )}

            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg p-3 ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-700 text-gray-100 font-mono text-sm'
                  }`}
                >
                  <pre className="whitespace-pre-wrap">{msg.content}</pre>
                </div>
              </div>
            ))}

            {/* Current streaming response */}
            {currentResponse && (
              <div className="flex justify-start">
                <div className="max-w-[80%] rounded-lg p-3 bg-gray-700 text-gray-100 font-mono text-sm">
                  <pre className="whitespace-pre-wrap">{currentResponse}</pre>
                  <Loader2 className="h-4 w-4 animate-spin mt-2 text-blue-400" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-gray-700 p-4">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={messages.length === 0 ? "Describe the LaTeX document you need..." : "Ask to add, remove, or modify parts..."}
                disabled={isGenerating}
                className="flex-1 bg-gray-700 text-white rounded-md px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isGenerating || !input.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isGenerating ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Send className="h-5 w-5" />
                )}
                Generate
              </button>
            </form>

            {messages.length > 0 && !isGenerating && (
              <button
                onClick={handleInsert}
                className="mt-3 w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-semibold"
              >
                Insert Latest Version into Editor
              </button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
