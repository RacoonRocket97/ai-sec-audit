// Mounts every feature router under /api (see app.js).
const { Router } = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
// Stage 4+: projects, scans, findings, admin

module.exports = router;
