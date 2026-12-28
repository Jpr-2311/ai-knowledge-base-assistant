import { useEffect, useRef, useState, type FormEvent } from 'react';
import Markdown from 'react-markdown';
import { api } from '../api/client';

type Conversation = {
  _id: string;
  question: string;
  answer: string;
  sources: { number: number; text: string }[];
  createdAt: string;
};

/** Chat about one document. */
export function AskPanel({ document, onClose }: { document: { _id: string; name: string }; onClose: () => void }) {
  const [items, setItems] = useState<Conversation[]>([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<{ conversations: Conversation[] }>(`/history?documentId=${document._id}&limit=20`)
      // The API returns newest first; a chat reads oldest first.
      .then((data) => setItems(data.conversations.reverse()))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [document._id]);

  useEffect(() => {
    // Braces matter: an effect must not return the value of scrollIntoView.
    end.current?.scrollIntoView();
  }, [items, asking]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setAsking(true);
    try {
      const data = await api<{ conversation: Conversation }>('/ask', { documentId: document._id, question });
      setItems((previous) => [...previous, data.conversation]);
      setQuestion('');
    } catch (err) {
      setError((err as Error).message); // the question stays in the box to retry
    } finally {
      setAsking(false);
    }
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 flex items-center justify-center bg-black/40 p-4">
      <div className="flex h-[85vh] w-full max-w-2xl flex-col rounded-xl bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="truncate font-semibold">Ask about {document.name}</h2>
          <button onClick={onClose} className="rounded-lg border border-slate-300 px-3 py-1 text-sm">
            Close
          </button>
        </div>

        <div className="mt-3 flex-1 space-y-4 overflow-auto">
          {loading && <p className="text-sm text-slate-500">Loading…</p>}
          {!loading && !items.length && !asking && (
            <p className="text-center text-slate-500">Ask your first question about this document.</p>
          )}
          {items.map((item) => (
            <article key={item._id} className="space-y-2">
              <p className="ml-auto w-fit max-w-[85%] rounded-xl bg-indigo-600 px-3 py-2 text-white">{item.question}</p>
              <div className="rounded-xl bg-slate-100 px-3 py-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-5">
                <Markdown>{item.answer}</Markdown>
                {item.sources.map((source) => (
                  <details key={source.number} className="mt-1 text-sm text-slate-600">
                    <summary className="cursor-pointer">Source [{source.number}]</summary>
                    <p className="mt-1 whitespace-pre-wrap">{source.text}</p>
                  </details>
                ))}
                <p className="mt-1 text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}</p>
              </div>
            </article>
          ))}
          {asking && <p className="text-sm text-slate-500">Thinking… the first question takes a little longer.</p>}
          <div ref={end} />
        </div>

        {error && (
          <p role="alert" className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
          <input
            autoFocus
            required
            minLength={3}
            maxLength={500}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            aria-label="Your question"
            placeholder="What is the leave policy?"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2"
          />
          <button disabled={asking} className="rounded-lg bg-indigo-600 px-4 font-medium text-white disabled:opacity-60">
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
