import { useEffect, useState } from 'react';
import Markdown from 'react-markdown';
import { api } from '../api/client';
import { formatDate } from '../utils/format';

type Item = { _id: string; documentName: string; question: string; answer: string; createdAt: string };
type History = { conversations: Item[]; total: number; page: number; pages: number };

const fieldClass = 'rounded-lg border border-gray-300 bg-white px-3 py-2';
const buttonClass = 'rounded-lg border border-gray-300 px-3 py-1 text-sm disabled:opacity-50';

export function HistoryPage() {
  const [data, setData] = useState<History | null>(null);
  const [documents, setDocuments] = useState<{ _id: string; name: string }[]>([]);
  const [filters, setFilters] = useState({ search: '', documentId: '', days: '' });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Options for the document filter.
  useEffect(() => {
    api<{ documents: { _id: string; name: string }[] }>('/documents?limit=50')
      .then((result) => setDocuments(result.documents))
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page) });
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
    const timer = setTimeout(() => {
      setLoading(true);
      setError('');
      api<History>(`/history?${params}`)
        .then((result) => !cancelled && setData(result))
        .catch((err: Error) => !cancelled && setError(err.message))
        .finally(() => !cancelled && setLoading(false));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filters, page]);

  const update = (change: Partial<typeof filters>) => {
    setFilters({ ...filters, ...change });
    setPage(1);
  };
  const filtered = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold">History</h2>
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          aria-label="Search conversations"
          placeholder="Search questions and answers"
          maxLength={100}
          value={filters.search}
          onChange={(e) => update({ search: e.target.value })}
          className={`min-w-0 flex-1 ${fieldClass}`}
        />
        <select
          aria-label="Filter by document"
          value={filters.documentId}
          onChange={(e) => update({ documentId: e.target.value })}
          className={`max-w-48 ${fieldClass}`}
        >
          <option value="">All documents</option>
          {documents.map((doc) => (
            <option key={doc._id} value={doc._id}>
              {doc.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by date"
          value={filters.days}
          onChange={(e) => update({ days: e.target.value })}
          className={fieldClass}
        >
          <option value="">Any time</option>
          <option value="1">Last 24 hours</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {loading && <p className="text-sm text-gray-600">Loading…</p>}
      {!loading && data?.total === 0 && (
        <p className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-gray-600">
          {filtered ? 'No conversations match.' : 'No conversations yet. Ask a question about a document.'}
        </p>
      )}

      <ul className="space-y-3">
        {data?.conversations.map((item) => (
          <li key={item._id} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="font-medium">{item.question}</p>
            <p className="text-xs text-gray-600">
              {item.documentName} · {formatDate(item.createdAt)}
            </p>
            <div className="mt-2 text-sm [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
              <Markdown>{item.answer}</Markdown>
            </div>
          </li>
        ))}
      </ul>

      {data && data.pages > 1 && (
        <nav className="flex items-center justify-center gap-3">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className={buttonClass}>
            Previous
          </button>
          <span className="text-sm">
            Page {page} of {data.pages}
          </span>
          <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className={buttonClass}>
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
