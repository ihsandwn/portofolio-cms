import ChatInterface from '@/components/ChatInterface';

export const dynamic = 'force-dynamic';

export default function Home() {
  return <ChatInterface maxBytes={Number(process.env.MAX_FILE_SIZE ?? 10 * 1024 * 1024)}
    ttlMinutes={Math.ceil(Number(process.env.DOCUMENT_TTL_MS ?? 1800000) / 60000)} />;
}
