// Mounts every feature router under /api (see app.js).
const { Router } = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const projectRoutes = require('./project.routes');
const { projectScansRouter, scansRouter } = require('./scan.routes');
const { scanFindingsRouter, findingsRouter } = require('./finding.routes');
const adminRoutes = require('./admin.routes');

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/projects/:projectId/scans', projectScansRouter); // before /projects
router.use('/projects', projectRoutes);
router.use('/scans/:scanId/findings', scanFindingsRouter); // before /scans
router.use('/scans', scansRouter);
router.use('/findings', findingsRouter);
router.use('/admin', adminRoutes);

module.exports = router;
