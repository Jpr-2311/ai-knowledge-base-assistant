import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { formatDate, formatSize } from '../utils/format';

type Dashboard = {
  totalDocuments: number;
  totalQuestions: number;
  questionsThisWeek: number;
  totalBytes: number;
  documentsByType: { type: string; count: number }[];
  recentUploads: { _id: string; name: string; createdAt: string }[];
  recentQuestions: { _id: string; question: string; documentName: string; createdAt: string }[];
};

export function DashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Dashboard>('/dashboard')
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) {
    return (
      <p role="alert" className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700">
        {error}
      </p>
    );
  }
  if (!data) return <p className="mt-6 text-sm text-slate-500">Loading…</p>;

  const stats = [
    { label: 'Total documents', value: data.totalDocuments },
    { label: 'Questions asked', value: data.totalQuestions },
    { label: 'Questions this week', value: data.questionsThisWeek },
    { label: 'Storage used', value: data.totalBytes ? formatSize(data.totalBytes) : '0 KB' },
  ];

  return (
    <div className="mt-6 space-y-6">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl bg-white p-4 shadow-sm">
            <dt className="text-sm text-slate-500">{stat.label}</dt>
            <dd className="text-2xl font-semibold">{stat.value}</dd>
          </div>
        ))}
      </dl>

      {data.documentsByType.length > 0 && (
        <p className="text-sm text-slate-600">
          By type: {data.documentsByType.map((t) => `${t.type.toUpperCase()} ${t.count}`).join(' · ')}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="min-w-0 rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold">Recent uploads</h2>
          {!data.recentUploads.length && (
            <p className="mt-2 text-sm text-slate-500">
              Nothing yet. <Link to="/documents" className="text-indigo-600 underline">Upload a document</Link>
            </p>
          )}
          <ul className="mt-2 space-y-2">
            {data.recentUploads.map((doc) => (
              <li key={doc._id}>
                <p className="truncate">{doc.name}</p>
                <p className="text-xs text-slate-500">{formatDate(doc.createdAt)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="min-w-0 rounded-xl bg-white p-4 shadow-sm">
          <h2 className="font-semibold">Recent questions</h2>
          {!data.recentQuestions.length && <p className="mt-2 text-sm text-slate-500">No questions yet.</p>}
          <ul className="mt-2 space-y-2">
            {data.recentQuestions.map((item) => (
              <li key={item._id}>
                <p className="truncate">{item.question}</p>
                <p className="truncate text-xs text-slate-500">
                  {item.documentName} · {formatDate(item.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
