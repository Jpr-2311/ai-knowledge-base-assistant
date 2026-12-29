import { useEffect, useState } from 'react';
import { api } from '../api/client';

export type Conversation = {
  _id: string;
  question: string;
  answer: string;
  sources: { number: number; text: string }[];
  createdAt: string;
};

/** Chat state for one document, shared by the Ask dialog and the chat widget. */
export function useConversation(documentId: string) {
  const [items, setItems] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api<{ conversations: Conversation[] }>(`/history?documentId=${documentId}&limit=20`)
      // The API returns newest first; a chat reads oldest first.
      .then((data) => setItems(data.conversations.reverse()))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [documentId]);

  /** Returns true when an answer arrived, so the caller can clear the input. */
  async function ask(question: string) {
    setError('');
    setAsking(true);
    try {
      const data = await api<{ conversation: Conversation }>('/ask', { documentId, question });
      setItems((previous) => [...previous, data.conversation]);
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setAsking(false);
    }
  }

  return { items, loading, asking, error, ask };
}
