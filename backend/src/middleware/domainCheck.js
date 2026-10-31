// Whitelist of valid academic domains
const ALLOWED_ACADEMIC_DOMAINS = [
  'kinnaird.edu.pk',
  'lums.edu.pk',
  'nust.edu.pk',
  'giki.edu.pk',
  'fast.nu.edu.pk'
];

module.exports = function domainCheck(req, res, next) {
  const { email } = req.body;

  if (!email || typeof email !== 'string') {
    return res.status(400).json({ error: 'Valid email is required.' });
  }

  const domain = email.split('@')[1]?.toLowerCase().trim();

  // Enforce institutional domain restriction
  const isAllowed = ALLOWED_ACADEMIC_DOMAINS.includes(domain) || domain.endsWith('.edu.pk') || domain.endsWith('.edu');

  if (!isAllowed) {
    return res.status(403).json({
      error: 'Access restricted. Please register using an authorized university email.'
    });
  }

  next();
};