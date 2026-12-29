import { useEffect, useRef, useState, type FormEvent } from 'react';
import Markdown from 'react-markdown';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useConversation } from '../hooks/useConversation';
import { Thinking } from './Thinking';

type Doc = { _id: string; name: string };

const SUGGESTIONS = [
  'What is this document about?',
  'What are the main rules?',
  'What numbers or limits are mentioned?',
];

/** Floating chat button, available on every signed-in page. */
export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [documents, setDocuments] = useState<Doc[] | null>(null);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');

  // Reload on every open, so new uploads and deletions show up.
  useEffect(() => {
    if (!open) return;
    setError('');
    api<{ documents: Doc[] }>('/documents?limit=50')
      .then((data) => setDocuments(data.documents))
      .catch((err: Error) => setError(err.message));

    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Keep the chosen document if it still exists, otherwise use the newest.
  const documentId = documents?.find((d) => d._id === selected)?._id ?? documents?.[0]?._id;

  return (
    <div className="fixed right-4 bottom-4 z-10 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="Chat assistant"
          className="flex h-[min(34rem,75vh)] w-[calc(100vw-2rem)] max-w-sm flex-col rounded-2xl border border-gray-200 bg-white p-4 text-black shadow-2xl"
        >
          <h2 className="font-semibold">Knowledge Assistant</h2>

          {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
          {!documents && !error && <p className="mt-3 text-sm text-gray-600">Loading…</p>}
          {documents && !documentId && (
            <p className="mt-3 text-sm text-gray-600">Upload a document first, then ask me about it.</p>
          )}

          {documents && documentId && (
            <>
              <select
                aria-label="Document to ask about"
                value={documentId}
                onChange={(e) => setSelected(e.target.value)}
                className="mt-3 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                {documents.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name}
                  </option>
                ))}
              </select>
              {/* The key gives each document its own fresh chat state. */}
              <Chat key={documentId} documentId={documentId} />
            </>
          )}
        </section>
      )}

      <button
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Close chat' : 'Open chat'}
        aria-expanded={open}
        className="flex size-14 items-center justify-center rounded-full bg-black text-white shadow-lg"
      >
        {open ? (
          <span aria-hidden="true" className="text-2xl">✕</span>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12Z" strokeLinejoin="round" />
            <path d="M8 12h.01M12 12h.01M16 12h.01" strokeWidth="3" strokeLinecap="round" />
          </svg>
        )}
      </button>
    </div>
  );
}

function Chat({ documentId }: { documentId: string }) {
  const { user } = useAuth();
  const { items, loading, asking, error, ask } = useConversation(documentId);
  const [question, setQuestion] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [items, asking]);

  async function send(text: string) {
    if (await ask(text)) setQuestion('');
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void send(question);
  }

  return (
    <>
      <div className="mt-3 flex-1 space-y-3 overflow-auto text-sm">
        {loading && <p className="text-gray-600">Loading…</p>}
        {!loading && !items.length && !asking && (
          <div className="space-y-2 pt-4 text-center">
            <p className="text-2xl font-semibold">Welcome, {user?.name}</p>
            <p className="pb-2 text-gray-600">Ask me anything about this document.</p>
            {SUGGESTIONS.map((text) => (
              <button
                key={text}
                onClick={() => void send(text)}
                className="block w-full rounded-full border border-gray-300 px-3 py-2"
              >
                {text}
              </button>
            ))}
          </div>
        )}
        {items.map((item) => (
          <article key={item._id} className="space-y-2">
            <p className="ml-auto w-fit max-w-[85%] rounded-lg bg-black px-3 py-2 text-white">{item.question}</p>
            <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
              <Markdown>{item.answer}</Markdown>
              {item.sources.map((source) => (
                <details key={source.number} className="mt-1 text-gray-600">
                  <summary>Source [{source.number}]</summary>
                  <p className="mt-1 whitespace-pre-wrap">{source.text}</p>
                </details>
              ))}
            </div>
          </article>
        ))}
        {asking && <Thinking />}
        <div ref={end} />
      </div>

      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          autoFocus
          required
          minLength={3}
          maxLength={500}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          aria-label="Ask the assistant"
          placeholder="How can I help you today?"
          className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-500 focus:border-black focus:outline-none"
        />
        <button disabled={asking} className="rounded-lg bg-black px-4 text-sm font-medium text-white disabled:opacity-60">
          Send
        </button>
      </form>
    </>
  );
}
