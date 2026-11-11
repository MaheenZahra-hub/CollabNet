/**
 * @file domainCheck.js
 * @description Validates whether an incoming email belongs to an educational domain (.edu, .edu.pk, etc.)
 * ES Module compatible ("type": "module").
 */

export const domainCheck = (req, res, next) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'Email is required for domain verification.',
    });
  }

  const emailRegex = /^[A-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;
  const institutionalDomainRegex = /\.(?:edu(?:\.pk)?|ac\.uk)$/i;

  if (email.length > 254 || !emailRegex.test(email) || !institutionalDomainRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid institutional educational email (e.g., student@university.edu.pk).',
    });
  }

  req.body.email = email;
  next();
};

export default domainCheck;