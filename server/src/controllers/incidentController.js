import Incident from '../models/Incident.js';

export const getIncidents = async (req, res) => {
  try {
    const { status, severity, search } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    }
    if (severity && severity !== 'all') {
      filter.severity = severity;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { service: regex }];
    }

    const incidents = await Incident.find(filter)
      .populate('runbook', 'title service category')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json(incidents);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to fetch incidents' });
  }
};

export const getIncidentById = async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id)
      .populate('runbook', 'title service category tags content')
      .populate('createdBy', 'name email');

    if (!incident) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    return res.status(200).json(incident);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to fetch incident' });
  }
};

export const createIncident = async (req, res) => {
  try {
    const { title, description, service, severity, status, runbook, resolutionNotes } = req.body;

    // TODO: Automatically set `resolvedAt = new Date()` when created with status === 'resolved'
    const incident = await Incident.create({
      title,
      description,
      service,
      severity,
      status,
      runbook: runbook || null,
      resolutionNotes,
      createdBy: req.user._id,
    });

    const populated = await incident.populate([
      { path: 'runbook', select: 'title service category' },
      { path: 'createdBy', select: 'name email' },
    ]);

    return res.status(201).json(populated);
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Failed to create incident' });
  }
};

export const updateIncident = async (req, res) => {
  try {
    const { title, description, service, severity, status, runbook, resolutionNotes } = req.body;

    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    if (title !== undefined) incident.title = title;
    if (description !== undefined) incident.description = description;
    if (service !== undefined) incident.service = service;
    if (severity !== undefined) incident.severity = severity;
    if (status !== undefined) incident.status = status;
    if (runbook !== undefined) incident.runbook = runbook || null;
    if (resolutionNotes !== undefined) incident.resolutionNotes = resolutionNotes;

    // TODO: Automatically manage `resolvedAt`:
    // - Set `incident.resolvedAt = new Date()` when transitioning into 'resolved'
    // - Clear `incident.resolvedAt = null` when reopening from 'resolved'

    const updated = await incident.save();
    const populated = await updated.populate([
      { path: 'runbook', select: 'title service category tags content' },
      { path: 'createdBy', select: 'name email' },
    ]);

    return res.status(200).json(populated);
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Failed to update incident' });
  }
};

export const deleteIncident = async (req, res) => {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    return res.status(200).json({ message: 'Incident deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to delete incident' });
  }
};

/**
 * TODO: Implement GET /api/incidents/stats using a MongoDB aggregation pipeline.
 *
 * Suggested response shape:
 * {
 *   total: Number,
 *   open: Number,
 *   critical: Number,
 *   resolved: Number,
 *   avgMttrMinutes: Number | null
 * }
 */
export const getIncidentStats = async (_req, res) => {
  return res.status(501).json({
    message: 'TODO: Implement GET /api/incidents/stats MongoDB aggregation pipeline',
  });
};
