// Mounts every feature router under /api (see app.js).
const { Router } = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const projectRoutes = require('./project.routes');
const { projectScansRouter, scansRouter } = require('./scan.routes');

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/projects/:projectId/scans', projectScansRouter); // before /projects
router.use('/projects', projectRoutes);
router.use('/scans', scansRouter);
// Stage 6+: findings, admin

module.exports = router;
