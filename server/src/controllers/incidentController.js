import Incident from '../models/Incident.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getIncidents = async (req, res, next) => {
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
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { service: regex }];
    }

    const incidents = await Incident.find(filter)
      .populate('runbook', 'title service category')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json(incidents);
  } catch (error) {
    return next(error);
  }
};

export const getIncidentById = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id)
      .populate('runbook', 'title service category tags content')
      .populate('createdBy', 'name email');

    if (!incident) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    return res.status(200).json(incident);
  } catch (error) {
    return next(error);
  }
};

export const createIncident = async (req, res, next) => {
  try {
    const { title, description, service, severity, status, runbook, resolutionNotes } = req.body;

    const resolvedAt = status === 'resolved' ? new Date() : null;
    const incident = await Incident.create({
      title,
      description,
      service,
      severity,
      status,
      runbook: runbook || null,
      resolutionNotes,
      resolvedAt,
      createdBy: req.user._id,
    });

    const populated = await incident.populate([
      { path: 'runbook', select: 'title service category' },
      { path: 'createdBy', select: 'name email' },
    ]);

    return res.status(201).json(populated);
  } catch (error) {
    return next(error);
  }
};

export const updateIncident = async (req, res, next) => {
  try {
    const { title, description, service, severity, status, runbook, resolutionNotes } = req.body;

    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    const previousStatus = incident.status;

    if (title !== undefined) incident.title = title;
    if (description !== undefined) incident.description = description;
    if (service !== undefined) incident.service = service;
    if (severity !== undefined) incident.severity = severity;
    if (status !== undefined) incident.status = status;
    if (runbook !== undefined) incident.runbook = runbook || null;
    if (resolutionNotes !== undefined) incident.resolutionNotes = resolutionNotes;

    if (incident.status === 'resolved') {
      if (previousStatus !== 'resolved' || !incident.resolvedAt) {
        incident.resolvedAt = new Date();
      }
    } else if (previousStatus === 'resolved' || incident.resolvedAt !== null) {
      incident.resolvedAt = null;
    }

    const updated = await incident.save();
    const populated = await updated.populate([
      { path: 'runbook', select: 'title service category tags content' },
      { path: 'createdBy', select: 'name email' },
    ]);

    return res.status(200).json(populated);
  } catch (error) {
    return next(error);
  }
};

export const deleteIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    return res.status(200).json({ message: 'Incident deleted' });
  } catch (error) {
    return next(error);
  }
};

export const getIncidentStats = async (_req, res, next) => {
  try {
    const [facetResult] = await Incident.aggregate([
      {
        $facet: {
          total: [{ $count: 'count' }],
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          bySeverity: [{ $group: { _id: '$severity', count: { $sum: 1 } } }],
          openCritical: [
            { $match: { severity: 'critical', status: { $ne: 'resolved' } } },
            { $count: 'count' },
          ],
          mttr: [
            {
              $match: {
                status: 'resolved',
                resolvedAt: { $ne: null },
              },
            },
            {
              $project: {
                durationMs: {
                  $max: [0, { $subtract: ['$resolvedAt', '$createdAt'] }],
                },
              },
            },
            {
              $group: {
                _id: null,
                avgDurationMs: { $avg: '$durationMs' },
              },
            },
          ],
        },
      },
    ]);

    const total = facetResult?.total?.[0]?.count || 0;

    const byStatus = {
      open: 0,
      investigating: 0,
      mitigated: 0,
      resolved: 0,
    };
    for (const item of facetResult?.byStatus || []) {
      if (item._id in byStatus) {
        byStatus[item._id] = item.count;
      }
    }

    const bySeverity = {
      low: 0,
      medium: 0,
      high: 0,
      critical: 0,
    };
    for (const item of facetResult?.bySeverity || []) {
      if (item._id in bySeverity) {
        bySeverity[item._id] = item.count;
      }
    }

    const openCritical = facetResult?.openCritical?.[0]?.count || 0;

    const avgDurationMs = facetResult?.mttr?.[0]?.avgDurationMs;
    const avgMttrMinutes =
      typeof avgDurationMs === 'number' ? Math.round(avgDurationMs / 60000) : null;

    return res.status(200).json({
      total,
      openCritical,
      byStatus,
      bySeverity,
      avgMttrMinutes,
    });
  } catch (error) {
    return next(error);
  }
};
