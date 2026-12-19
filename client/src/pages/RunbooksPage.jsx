import { BookOpen, Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { apiRequest } from '../api/client.js';
import RunbookModal from '../components/RunbookModal.jsx';

export default function RunbooksPage() {
  const [runbooks, setRunbooks] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRunbook, setEditingRunbook] = useState(null);

  const fetchRunbooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      const query = params.toString();
      const data = await apiRequest(`/runbooks${query ? `?${query}` : ''}`);
      setRunbooks(data);
      setSelectedId((prev) => {
        if (prev && data.some((rb) => rb._id === prev)) return prev;
        return data[0]?._id || null;
      });
    } catch (err) {
      setError(err.message || 'Failed to load runbooks');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchRunbooks();
  }, [fetchRunbooks]);

  const selectedRunbook = runbooks.find((rb) => rb._id === selectedId) || null;

  const handleSave = async (payload) => {
    if (editingRunbook) {
      const updated = await apiRequest(`/runbooks/${editingRunbook._id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setRunbooks((prev) => prev.map((rb) => (rb._id === updated._id ? updated : rb)));
      setSelectedId(updated._id);
    } else {
      const created = await apiRequest('/runbooks', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setRunbooks((prev) => [created, ...prev]);
      setSelectedId(created._id);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this runbook permanently?')) return;
    try {
      await apiRequest(`/runbooks/${id}`, { method: 'DELETE' });
      const remaining = runbooks.filter((rb) => rb._id !== id);
      setRunbooks(remaining);
      if (selectedId === id) {
        setSelectedId(remaining[0]?._id || null);
      }
    } catch (err) {
      setError(err.message || 'Failed to delete runbook');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Runbooks Library</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Standardized Markdown playbooks for diagnosing and resolving incidents.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingRunbook(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Runbook
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sidebar list */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search runbooks..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="space-y-2">
            {loading ? (
              <div className="p-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-500">
                Loading runbooks...
              </div>
            ) : runbooks.length === 0 ? (
              <div className="p-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-500">
                No runbooks found.
              </div>
            ) : (
              runbooks.map((rb) => {
                const active = rb._id === selectedId;
                return (
                  <button
                    key={rb._id}
                    type="button"
                    onClick={() => setSelectedId(rb._id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors ${
                      active
                        ? 'bg-blue-50 border-blue-200'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <p className="font-semibold text-sm text-slate-900">{rb.title}</p>
                    <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-500">
                      <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                        {rb.service}
                      </span>
                      <span>{rb.category}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Markdown Preview Pane */}
        <div className="lg:col-span-2">
          {selectedRunbook ? (
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-slate-200 mb-4">
                <div>
                  <div className="flex items-center gap-2 text-blue-600 text-xs font-medium mb-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{selectedRunbook.category}</span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">{selectedRunbook.title}</h2>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      {selectedRunbook.service}
                    </span>
                    {selectedRunbook.tags?.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRunbook(selectedRunbook);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(selectedRunbook._id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-sm font-medium text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              <div className="markdown-body">
                <ReactMarkdown>{selectedRunbook.content}</ReactMarkdown>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              Select a runbook to preview its Markdown steps, or create a new one.
            </div>
          )}
        </div>
      </div>

      <RunbookModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        initialRunbook={editingRunbook}
      />
    </div>
  );
}
