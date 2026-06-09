const express = require('express');
const router = express.Router();
const Interview = require('../models/Interview');
const Candidate = require('../models/Candidate');
const Position = require('../models/Position');

router.get('/', async (req, res) => {
  try {
    const { candidateId, positionId, status, keyword } = req.query;
    const filter = {};
    if (candidateId) filter.candidateId = candidateId;
    if (positionId) filter.positionId = positionId;
    if (status) filter.status = status;
    if (keyword) {
      filter.$or = [
        { candidateName: { $regex: keyword, $options: 'i' } },
        { interviewNo: { $regex: keyword, $options: 'i' } }
      ];
    }
    const list = await Interview.find(filter).sort({ scheduledAt: -1 });
    res.json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const doc = await Interview.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: '面试不存在' });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/check-conflict', async (req, res) => {
  try {
    const { interviewers, scheduledAt, duration, excludeId } = req.body;
    if (!interviewers || !scheduledAt) {
      return res.status(400).json({ success: false, message: '缺少必要参数' });
    }

    const start = new Date(scheduledAt);
    const dur = Number(duration) || 60;
    const end = new Date(start.getTime() + dur * 60 * 1000);

    const interviewerNames = interviewers
      .map((i) => i?.name)
      .filter(Boolean);
    const interviewerEmails = interviewers
      .map((i) => i?.email)
      .filter(Boolean);

    if (interviewerNames.length === 0 && interviewerEmails.length === 0) {
      return res.json({ success: true, data: { conflicts: [] } });
    }

    const filter = {
      status: { $ne: '已取消' },
      $or: [
        { 'interviewers.name': { $in: interviewerNames } },
        { 'interviewers.email': { $in: interviewerEmails } },
      ],
      scheduledAt: { $lt: end },
    };

    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    const existing = await Interview.find(filter);

    const conflicts = existing.filter((iv) => {
      const ivEnd = new Date(iv.scheduledAt).getTime() + (iv.duration || 60) * 60 * 1000;
      return new Date(iv.scheduledAt) < end && ivEnd > start.getTime();
    });

    const conflictDetails = conflicts.map((iv) => ({
      interviewId: iv._id,
      candidateName: iv.candidateName,
      interviewNo: iv.interviewNo,
      scheduledAt: iv.scheduledAt,
      duration: iv.duration,
      stage: iv.stage,
      conflictingInterviewers: iv.interviewers.filter((i) => {
        const nameMatch = interviewerNames.includes(i.name);
        const emailMatch = interviewerEmails.includes(i.email);
        return nameMatch || emailMatch;
      }),
    }));

    res.json({ success: true, data: { conflicts: conflictDetails } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

function genInterviewNo() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `IV-${y}${m}${d}-${rand}`;
}

router.post('/', async (req, res) => {
  try {
    const body = { ...req.body };

    if (!body.interviewNo) {
      let unique = false;
      let attempt = 0;
      while (!unique && attempt < 10) {
        const candidate = genInterviewNo();
        const exists = await Interview.findOne({ interviewNo: candidate });
        if (!exists) {
          body.interviewNo = candidate;
          unique = true;
        }
        attempt++;
      }
      if (!body.interviewNo) {
        body.interviewNo = `IV-${Date.now()}`;
      }
    }

    if (!body.status) {
      body.status = '待面试';
    }

    if (body.candidateId && !body.candidateName) {
      try {
        const c = await Candidate.findById(body.candidateId);
        if (c) body.candidateName = c.name;
      } catch (_) {}
    }

    if (body.positionId && !body.positionName) {
      try {
        const p = await Position.findById(body.positionId);
        if (p) body.positionName = p.name;
      } catch (_) {}
    }

    const doc = new Interview(body);
    doc.notified = true;
    await doc.save();
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const doc = await Interview.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: '面试不存在' });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:id/submit-evaluation', async (req, res) => {
  try {
    const { dimensions, overallScore, overallEvaluation, recommendation } = req.body;
    const doc = await Interview.findByIdAndUpdate(req.params.id, {
      dimensions,
      overallScore,
      overallEvaluation,
      recommendation,
      status: '已完成',
      completedAt: new Date()
    }, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: '面试不存在' });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await Interview.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
