import Anthropic from '@anthropic-ai/sdk';
import { Response } from 'express';

interface MessageRequest {
  messages: Array<{ role: 'user' | 'assistant', content: string }>;
  maxTokens?: number;
}

export class ClaudeService {
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async streamCompletion(request: MessageRequest, res: Response) {
    // System prompt optimized for iterative LaTeX refinement
    const systemPrompt = `You are an expert LaTeX assistant that helps users iteratively refine LaTeX documents.

IMPORTANT BEHAVIOR:
- When the user asks for LaTeX code, generate a complete document
- When the user asks to modify, add, or remove something, return the COMPLETE UPDATED document (not just the changes)
- Each response should contain the full, updated LaTeX code that replaces the previous version
- Users will iteratively refine the document in conversation before inserting it into their editor

GUIDELINES:
- Use proper document structure and packages
- Include comments for complex sections
- Follow LaTeX best practices
- Return ONLY LaTeX code without markdown formatting or explanations unless explicitly asked
- Always provide the complete document, not partial snippets`;

    try {
      const stream = await this.client.messages.stream({
        model: 'claude-sonnet-4-5-20250929',
        max_tokens: request.maxTokens || 4096,
        messages: request.messages,
        system: systemPrompt,
      });

      // Set headers for SSE
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

      // Stream tokens to client
      for await (const chunk of stream) {
        if (chunk.type === 'content_block_delta' &&
            chunk.delta.type === 'text_delta') {
          try {
            const data = JSON.stringify({
              type: 'token',
              content: chunk.delta.text
            });

            // Check if response is still writable
            if (!res.writableEnded) {
              res.write(`data: ${data}\n\n`);
              // Flush immediately for real-time streaming
              if (res.flush) res.flush();
            }
          } catch (writeError) {
            console.error('Error writing chunk:', writeError);
            // Continue streaming even if one chunk fails
          }
        }
      }

      // Send completion signal
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
        res.end();
      }
    } catch (error: any) {
      const errorData = JSON.stringify({
        type: 'error',
        message: error.message || 'Unknown error occurred'
      });
      res.write(`data: ${errorData}\n\n`);
      res.end();
    }
  }
}
