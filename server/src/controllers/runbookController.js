import Runbook from '../models/Runbook.js';

export const getRunbooks = async (req, res) => {
  try {
    const { search, service } = req.query;
    const filter = {};

    if (service && service !== 'all') {
      filter.service = service;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { service: regex }, { category: regex }, { content: regex }];
    }

    const runbooks = await Runbook.find(filter)
      .populate('createdBy', 'name email')
      .sort({ updatedAt: -1 });

    return res.status(200).json(runbooks);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to fetch runbooks' });
  }
};

export const getRunbookById = async (req, res) => {
  try {
    const runbook = await Runbook.findById(req.params.id).populate('createdBy', 'name email');
    if (!runbook) {
      return res.status(404).json({ message: 'Runbook not found' });
    }
    return res.status(200).json(runbook);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to fetch runbook' });
  }
};

export const createRunbook = async (req, res) => {
  try {
    const { title, service, category, tags, content } = req.body;

    const runbook = await Runbook.create({
      title,
      service,
      category,
      tags: Array.isArray(tags) ? tags : [],
      content,
      createdBy: req.user._id,
    });

    const populated = await runbook.populate('createdBy', 'name email');
    return res.status(201).json(populated);
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Failed to create runbook' });
  }
};

export const updateRunbook = async (req, res) => {
  try {
    const { title, service, category, tags, content } = req.body;

    const runbook = await Runbook.findById(req.params.id);
    if (!runbook) {
      return res.status(404).json({ message: 'Runbook not found' });
    }

    if (title !== undefined) runbook.title = title;
    if (service !== undefined) runbook.service = service;
    if (category !== undefined) runbook.category = category;
    if (tags !== undefined) runbook.tags = Array.isArray(tags) ? tags : [];
    if (content !== undefined) runbook.content = content;

    const updated = await runbook.save();
    const populated = await updated.populate('createdBy', 'name email');
    return res.status(200).json(populated);
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Failed to update runbook' });
  }
};

export const deleteRunbook = async (req, res) => {
  try {
    const runbook = await Runbook.findByIdAndDelete(req.params.id);
    if (!runbook) {
      return res.status(404).json({ message: 'Runbook not found' });
    }
    return res.status(200).json({ message: 'Runbook deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to delete runbook' });
  }
};
