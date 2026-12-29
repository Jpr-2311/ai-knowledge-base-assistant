import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { api } from '../api/client';
import { formatSize } from '../utils/format';
import { AskPanel } from './AskPanel';

type Doc = {
  _id: string;
  name: string;
  type: 'pdf' | 'txt' | 'md';
  size: number;
  pageCount?: number;
  createdAt: string;
};
type DocList = { documents: Doc[]; total: number; page: number; pages: number };

const MAX_BYTES = 5 * 1024 * 1024;
const buttonClass = 'rounded-lg border border-gray-300 px-3 py-1 text-sm disabled:opacity-50';

export function Documents() {
  const [list, setList] = useState<DocList | null>(null);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  // Kept apart from action errors, so a successful reload clears only this one.
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<{ name: string; text: string } | null>(null);
  const [asking, setAsking] = useState<Doc | null>(null);
  // Changing this number reloads the list after an upload or delete.
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let cancelled = false; // ignore a slow response that a newer one has replaced
    const params = new URLSearchParams({ page: String(page), ...(search && { search }), ...(type && { type }) });
    // Wait briefly so typing does not send a request per keystroke.
    const timer = setTimeout(() => {
      setLoading(true);
      api<DocList>(`/documents?${params}`)
        .then((data) => {
          if (cancelled) return;
          setLoadError('');
          // Deleting the last item on a page leaves it empty, so step back.
          if (data.page > data.pages) setPage(data.pages);
          else setList(data);
        })
        .catch((err: Error) => !cancelled && setLoadError(err.message))
        .finally(() => !cancelled && setLoading(false));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, type, page, version]);

  /** Runs an action and shows its error message if it fails. */
  async function run(action: () => Promise<void>) {
    setError('');
    try {
      await action();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    // Quick check in the browser; the server checks again.
    if (file.size > MAX_BYTES) {
      setError('The file is too large. The limit is 5 MB');
    } else {
      setUploading(true);
      await run(async () => {
        const form = new FormData();
        form.append('file', file);
        await api('/documents', form);
        setPage(1);
        reload();
      });
      setUploading(false);
    }
    input.value = ''; // lets the same file be chosen again
  }

  const openPreview = (doc: Doc) =>
    run(async () => {
      const data = await api<{ document: { name: string; text: string } }>(`/documents/${doc._id}`);
      setPreview(data.document);
    });

  const remove = (doc: Doc) => {
    if (!window.confirm(`Delete "${doc.name}"? This cannot be undone.`)) return;
    void run(async () => {
      await api(`/documents/${doc._id}`, undefined, 'DELETE');
      reload();
    });
  };

  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-semibold">Documents</h2>
      <label className="block rounded-lg border-2 border-dashed border-gray-400 bg-white p-6 text-center">
        <span className="font-medium">{uploading ? 'Uploading…' : 'Upload a document'}</span>
        <span className="block text-sm text-gray-600">PDF, TXT or Markdown, up to 5 MB</span>
        <input
          type="file"
          accept=".pdf,.txt,.md,.markdown"
          onChange={handleUpload}
          disabled={uploading}
          className="mt-3 text-sm file:mr-3 file:rounded-lg file:border file:border-gray-300 file:bg-white file:px-3 file:py-1"
        />
      </label>

      {(error || loadError) && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error || loadError}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          aria-label="Search documents"
          placeholder="Search by name"
          maxLength={100}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2"
        />
        <select
          aria-label="Filter by type"
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2"
        >
          <option value="">All types</option>
          <option value="pdf">PDF</option>
          <option value="txt">TXT</option>
          <option value="md">Markdown</option>
        </select>
      </div>

      {loading && <p className="text-sm text-gray-600">Loading…</p>}
      {!loading && list?.total === 0 && (
        <p className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-gray-600">
          {search || type ? 'No documents match your search.' : 'No documents yet. Upload one to get started.'}
        </p>
      )}

      <ul className="space-y-2">
        {list?.documents.map((doc) => (
          <li key={doc._id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{doc.name}</p>
              <p className="text-sm text-gray-600">
                {doc.type.toUpperCase()} · {formatSize(doc.size)}
                {doc.pageCount ? ` · ${doc.pageCount} pages` : ''} · {new Date(doc.createdAt).toLocaleString()}
              </p>
            </div>
            <button
              onClick={() => setAsking(doc)}
              className="rounded-lg bg-black px-3 py-1 text-sm text-white"
            >
              Ask
            </button>
            <button onClick={() => openPreview(doc)} className={buttonClass}>
              Preview
            </button>
            <button onClick={() => remove(doc)} className={`${buttonClass} text-red-700`}>
              Delete
            </button>
          </li>
        ))}
      </ul>

      {list && list.pages > 1 && (
        <nav className="flex items-center justify-center gap-3">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className={buttonClass}>
            Previous
          </button>
          <span className="text-sm">
            Page {page} of {list.pages}
          </span>
          <button disabled={page >= list.pages} onClick={() => setPage(page + 1)} className={buttonClass}>
            Next
          </button>
        </nav>
      )}

      {asking && <AskPanel document={asking} onClose={() => setAsking(null)} />}

      {preview && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4">
          <div className="flex max-h-[80vh] w-full max-w-2xl flex-col rounded-lg bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="truncate font-semibold">{preview.name}</h2>
              <button autoFocus onClick={() => setPreview(null)} className={buttonClass}>
                Close
              </button>
            </div>
            <pre className="mt-3 overflow-auto text-sm whitespace-pre-wrap">{preview.text}</pre>
          </div>
        </div>
      )}
    </section>
  );
}
