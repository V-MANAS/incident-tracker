import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';

export default function RunbookModal({ isOpen, onClose, onSave, initialRunbook }) {
  const [title, setTitle] = useState('');
  const [service, setService] = useState('');
  const [category, setCategory] = useState('General');
  const [tagsText, setTagsText] = useState('');
  const [content, setContent] = useState('');
  const [tab, setTab] = useState('write');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      setTitle(initialRunbook?.title || '');
      setService(initialRunbook?.service || '');
      setCategory(initialRunbook?.category || 'General');
      setTagsText((initialRunbook?.tags || []).join(', '));
      setContent(
        initialRunbook?.content ||
          '## Symptoms\n- Describe observable impact.\n\n## Immediate Mitigation\n1. Step one\n2. Step two\n\n## Verification\n- Confirm recovery metrics.'
      );
      setTab('write');
      setError('');
      setFieldErrors({});
    }
  }, [isOpen, initialRunbook]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSaving(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await onSave({ title, service, category, tags, content });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save runbook');
      if (Array.isArray(err.errors)) {
        const nextErrors = {};
        for (const issue of err.errors) {
          if (issue.path && !nextErrors[issue.path]) {
            nextErrors[issue.path] = issue.message;
          }
        }
        setFieldErrors(nextErrors);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">
            {initialRunbook ? 'Edit Runbook' : 'New Runbook'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
              <input
                type="text"
                required
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. PostgreSQL Connection Pool Exhaustion"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {fieldErrors.title && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Service</label>
              <input
                type="text"
                required
                maxLength={80}
                value={service}
                onChange={(e) => setService(e.target.value)}
                placeholder="e.g. payments-db"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {fieldErrors.service && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.service}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
              <input
                type="text"
                maxLength={80}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Database"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {fieldErrors.category && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.category}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Tags <span className="text-slate-400 font-normal">(comma-separated)</span>
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="postgres, latency, connections"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {fieldErrors.tags && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.tags}</p>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-slate-700">
                Playbook Content (Markdown)
              </label>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setTab('write')}
                  className={`px-3 py-1 rounded-md font-medium ${
                    tab === 'write'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setTab('preview')}
                  className={`px-3 py-1 rounded-md font-medium ${
                    tab === 'preview'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Preview
                </button>
              </div>
            </div>

            {tab === 'write' ? (
              <textarea
                required
                maxLength={20000}
                rows={10}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            ) : (
              <div className="min-h-[210px] p-4 rounded-lg border border-slate-200 bg-slate-50 markdown-body overflow-y-auto">
                <ReactMarkdown>{content || '_Nothing to preview yet._'}</ReactMarkdown>
              </div>
            )}
            {fieldErrors.content && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.content}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : initialRunbook ? 'Save Changes' : 'Create Runbook'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
