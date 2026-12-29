import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Icon, type IconName } from '../components/Icon';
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
  const { user } = useAuth();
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
  if (!data) return <p className="mt-6 text-sm text-gray-600">Loading…</p>;

  const stats: { label: string; value: string | number; icon: IconName }[] = [
    { label: 'Total documents', value: data.totalDocuments, icon: 'document' },
    { label: 'Questions asked', value: data.totalQuestions, icon: 'question' },
    { label: 'This week', value: data.questionsThisWeek, icon: 'calendar' },
    { label: 'Storage used', value: data.totalBytes ? formatSize(data.totalBytes) : '0 KB', icon: 'storage' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-linear-to-br from-black to-gray-700 p-6 text-white shadow-lg">
        <div>
          <h2 className="text-2xl font-semibold">Welcome back, {user?.name}</h2>
          <p className="mt-1 text-sm text-gray-300">Upload a document and ask questions about it.</p>
        </div>
        <Link to="/documents" className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black">
          Upload document
        </Link>
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className={`${card} flex items-center gap-3 p-4`}>
            <IconBox name={stat.icon} />
            <div className="min-w-0">
              <dt className="text-xs text-gray-500">{stat.label}</dt>
              <dd className="text-2xl font-semibold">{stat.value}</dd>
            </div>
          </div>
        ))}
      </dl>

      {data.documentsByType.length > 0 && (
        <p className="text-sm text-gray-600">
          By type: {data.documentsByType.map((t) => `${t.type.toUpperCase()} ${t.count}`).join(' · ')}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} min-w-0 p-5`}>
          <h3 className="font-semibold">Recent uploads</h3>
          {!data.recentUploads.length && (
            <p className="mt-2 text-sm text-gray-500">
              Nothing yet. <Link to="/documents" className="text-black underline">Upload a document</Link>
            </p>
          )}
          <ul className="mt-3 space-y-3">
            {data.recentUploads.map((doc) => (
              <Row key={doc._id} icon="document" title={doc.name} detail={formatDate(doc.createdAt)} />
            ))}
          </ul>
        </section>

        <section className={`${card} min-w-0 p-5`}>
          <h3 className="font-semibold">Recent questions</h3>
          {!data.recentQuestions.length && <p className="mt-2 text-sm text-gray-500">No questions yet.</p>}
          <ul className="mt-3 space-y-3">
            {data.recentQuestions.map((item) => (
              <Row
                key={item._id}
                icon="question"
                title={item.question}
                detail={`${item.documentName} · ${formatDate(item.createdAt)}`}
              />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

const card = 'rounded-2xl border border-gray-200 bg-white shadow-sm';

function IconBox({ name }: { name: IconName }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-black text-white">
      <Icon name={name} />
    </span>
  );
}

function Row({ icon, title, detail }: { icon: IconName; title: string; detail: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gray-100">
        <Icon name={icon} className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm">{title}</p>
        <p className="truncate text-xs text-gray-500">{detail}</p>
      </div>
    </li>
  );
}
