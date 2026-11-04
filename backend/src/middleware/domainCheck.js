/**
 * @file domainCheck.js
 * @description Validates whether an incoming email belongs to an educational domain (.edu, .edu.pk, etc.)
 * ES Module compatible ("type": "module").
 */

export const domainCheck = (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'Email is required for domain verification.',
    });
  }

  // Regex check for educational or institutional email domains
  const eduRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.(edu|edu\.pk|ac\.uk)$/i;

  if (!eduRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid institutional educational email (e.g., student@university.edu.pk).',
    });
  }

  next();
};

export default domainCheck;