router.post('/match', verifyToken, matchController.getMatches);
router.post('/roadmap', verifyToken, roadmapController.generateRoadmap);

const rateLimit = require('express-rate-limit');

// Limit each IP to 15 AI requests every 15 minutes
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { error: 'Too many AI requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiter to all AI generation routes
router.use(aiLimiter);