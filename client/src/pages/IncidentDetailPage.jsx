import { ArrowLeft, BookOpen, Edit2, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { SeverityBadge, StatusBadge } from '../components/StatusBadge.jsx';

function formatMinutes(minutes) {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes)) {
    return '—';
  }
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export default function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchIncident = async () => {
      try {
        const data = await apiRequest(`/incidents/${id}`);
        setIncident(data);
      } catch (err) {
        setError(err.message || 'Failed to load incident');
      } finally {
        setLoading(false);
      }
    };
    fetchIncident();
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm('Delete this incident permanently?')) return;
    try {
      await apiRequest(`/incidents/${id}`, { method: 'DELETE' });
      navigate('/');
    } catch (err) {
      setError(err.message || 'Failed to delete incident');
    }
  };

  if (loading) {
    return <div className="text-sm text-slate-500">Loading incident details...</div>;
  }

  if (error || !incident) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error || 'Incident not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{incident.title}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
              {incident.service}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/incidents/${incident._id}/edit`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Edit2 className="w-4 h-4" />
            Edit
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-3">
              Description
            </h2>
            <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {incident.description || 'No description provided.'}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-3">
              Resolution Notes
            </h2>
            <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {incident.resolutionNotes || 'No resolution notes recorded yet.'}
            </p>
          </div>

          {incident.runbook && (
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-200">
                <BookOpen className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
                  Linked Runbook: {incident.runbook.title || 'Untitled Runbook'}
                </h2>
              </div>
              <div className="markdown-body">
                <ReactMarkdown>{incident.runbook.content || ''}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-sm">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Timeline &amp; Metadata
            </h2>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Created</span>
              <span className="text-slate-900 text-right">
                {new Date(incident.createdAt).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Updated</span>
              <span className="text-slate-900 text-right">
                {new Date(incident.updatedAt).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Resolved</span>
              <span className="text-slate-900 text-right">
                {incident.resolvedAt ? new Date(incident.resolvedAt).toLocaleString() : '—'}
              </span>
            </div>
            {incident.resolvedAt && incident.createdAt && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Duration</span>
                <span className="text-slate-900 text-right">
                  {formatMinutes(
                    Math.max(
                      0,
                      Math.round(
                        (new Date(incident.resolvedAt) - new Date(incident.createdAt)) / 60000
                      )
                    )
                  )}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Reporter</span>
              <span className="text-slate-900 text-right">
                {incident.createdBy?.name || 'Unknown'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
