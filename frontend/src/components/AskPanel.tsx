import { useEffect, useRef, useState, type FormEvent } from 'react';
import Markdown from 'react-markdown';
import { useConversation } from '../hooks/useConversation';

/** Chat about one document. */
export function AskPanel({ document, onClose }: { document: { _id: string; name: string }; onClose: () => void }) {
  const { items, loading, asking, error, ask } = useConversation(document._id);
  const [question, setQuestion] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Braces matter: an effect must not return the value of scrollIntoView.
    end.current?.scrollIntoView();
  }, [items, asking]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // If it fails, the question stays in the box to retry.
    if (await ask(question)) setQuestion('');
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4">
      <div className="flex h-[85vh] w-full max-w-2xl flex-col rounded-lg bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="truncate font-semibold">Ask about {document.name}</h2>
          <button onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-1 text-sm">
            Close
          </button>
        </div>

        <div className="mt-3 flex-1 space-y-4 overflow-auto">
          {loading && <p className="text-sm text-gray-600">Loading…</p>}
          {!loading && !items.length && !asking && (
            <p className="text-center text-gray-600">Ask your first question about this document.</p>
          )}
          {items.map((item) => (
            <article key={item._id} className="space-y-2">
              <p className="ml-auto w-fit max-w-[85%] rounded-lg bg-black px-3 py-2 text-white">{item.question}</p>
              <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-5">
                <Markdown>{item.answer}</Markdown>
                {item.sources.map((source) => (
                  <details key={source.number} className="mt-1 text-sm text-gray-600">
                    <summary className="cursor-pointer">Source [{source.number}]</summary>
                    <p className="mt-1 whitespace-pre-wrap">{source.text}</p>
                  </details>
                ))}
                <p className="mt-1 text-xs text-gray-600">{new Date(item.createdAt).toLocaleString()}</p>
              </div>
            </article>
          ))}
          {asking && <p className="text-sm text-gray-600">Thinking… the first question takes a little longer.</p>}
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
            placeholder="Ask anything about this document"
            className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2"
          />
          <button disabled={asking} className="rounded-lg bg-black px-4 font-medium text-white disabled:opacity-60">
            Ask
          </button>
        </form>
        <p className="mt-1 text-right text-xs text-gray-600">{question.length}/500</p>
      </div>
    </div>
  );
}
