export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onComplete: () => void;
  onError: (error: string) => void;
}

export async function generateLatex(
  messages: Message[],
  callbacks: StreamCallbacks
): Promise<void> {
  const response = await fetch('http://localhost:8086/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, maxTokens: 4096 }),
  });

  if (!response.ok) {
    const error = await response.json();
    callbacks.onError(error.error || 'Failed to connect to AI service');
    return;
  }

  const reader = response.body?.getReader();
  const decoder = new TextDecoder();

  if (!reader) {
    callbacks.onError('No response stream available');
    return;
  }

  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      // Decode chunk and add to buffer
      buffer += decoder.decode(value, { stream: true });

      // Split by newlines but keep the last incomplete line in buffer
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // Keep last incomplete line

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue; // Skip empty data lines

            const data = JSON.parse(jsonStr);

            switch (data.type) {
              case 'token':
                callbacks.onToken(data.content);
                break;
              case 'done':
                callbacks.onComplete();
                return;
              case 'error':
                callbacks.onError(data.message);
                return;
            }
          } catch (parseError) {
            // Log parse error but continue processing other lines
            console.warn('Failed to parse SSE line:', line, parseError);
            // Don't stop the stream for parse errors
          }
        }
      }
    }

    // Process any remaining buffer
    if (buffer.trim()) {
      if (buffer.startsWith('data: ')) {
        try {
          const data = JSON.parse(buffer.slice(6).trim());
          if (data.type === 'done') {
            callbacks.onComplete();
          } else if (data.type === 'error') {
            callbacks.onError(data.message);
          }
        } catch (e) {
          console.warn('Failed to parse final buffer:', buffer);
        }
      }
    }
  } catch (error: any) {
    callbacks.onError(error.message || 'Stream processing failed');
  }
}
