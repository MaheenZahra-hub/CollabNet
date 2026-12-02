export default function requireVerifiedEmail(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: "Unauthorized: Authentication required.",
    });
  }

  if (req.user.email_verified !== true) {
    return res.status(403).json({
      error:
        "Email verification required. Please verify your email before continuing.",
      code: "EMAIL_NOT_VERIFIED",
    });
  }

  next();
}
