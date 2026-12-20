import { NextRequest, NextResponse } from 'next/server';
import {
  ChatProviderId,
  ChatTurn,
  generateCyberShieldReply,
  getChatbotServerStatus,
} from '@/lib/server/chatbot';
import { getRequestSession, getClientIp } from '@/lib/server/requestAuth';
import { enforceRateLimit, rateLimitExceededResponse } from '@/lib/server/rateLimit';

const ALLOWED_PROVIDERS = new Set<ChatProviderId>([
  'auto',
  'gemini',
  'groq',
  'openai',
  'openrouter',
  'anthropic',
  'custom',
  'built-in',
]);

export async function GET() {
  return NextResponse.json(getChatbotServerStatus());
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getRequestSession(req);
    const ip = getClientIp(req);

    const rl = await enforceRateLimit({
      key: auth ? `chat:user:${auth.user.id}` : `chat:guest:${ip}`,
      limit: auth ? 40 : 20,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl, 'Chatbot message rate limit exceeded. Please wait a moment.');
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON request payload.' }, { status: 400 });
    }

    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message || message.length > 2000) {
      return NextResponse.json(
        { error: 'Please enter a message between 1 and 2,000 characters.' },
        { status: 400 }
      );
    }

    const rawProvider = typeof body.provider === 'string' ? body.provider.trim().toLowerCase() : 'auto';
    if (!ALLOWED_PROVIDERS.has(rawProvider as ChatProviderId)) {
      return NextResponse.json({ error: 'Unsupported AI provider selection.' }, { status: 400 });
    }

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const history: ChatTurn[] = rawHistory
      .filter(
        (item: unknown): item is { role: 'user' | 'assistant'; content: string } =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as { role?: unknown }).role === 'user' ||
            (item as { role?: unknown }).role === 'assistant') &&
          typeof (item as { content?: unknown }).content === 'string'
      )
      .slice(-10)
      .map((item: { role: 'user' | 'assistant'; content: string }) => ({
        role: item.role,
        content: item.content.trim().slice(0, 2000),
      }))
      .filter((item: ChatTurn) => item.content.length > 0);

    const currentPath =
      typeof body.currentPath === 'string' ? body.currentPath.slice(0, 200) : undefined;
    const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim().slice(0, 300) : undefined;
    const model = typeof body.model === 'string' ? body.model.trim().slice(0, 120) : undefined;
    const customBaseUrl =
      typeof body.customBaseUrl === 'string' ? body.customBaseUrl.trim().slice(0, 400) : undefined;

    const result = await generateCyberShieldReply({
      message,
      history,
      context: {
        role: auth?.user.role ?? 'guest',
        userName: auth?.user.name,
        currentPath,
      },
      provider: rawProvider as ChatProviderId,
      apiKey,
      model,
      customBaseUrl,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to process chat message.';
    const isClientInputErr =
      /Invalid custom AI|https:\/\/|private or local|Custom provider requires|Missing API key/i.test(
        message
      );
    return NextResponse.json({ error: message }, { status: isClientInputErr ? 400 : 502 });
  }
}
