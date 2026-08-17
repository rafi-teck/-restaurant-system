const { verifyToken } = require("../utils/jwt");

// Verifies the JWT on the Authorization header and attaches the user payload to req.user
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "লগইন প্রয়োজন (missing token)" });
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch (err) {
    return res.status(401).json({ error: "সেশন মেয়াদোত্তীর্ণ, আবার লগইন করুন" });
  }
}

// Usage: requireRole("OWNER", "MANAGER")
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "এই কাজের অনুমতি আপনার নেই" });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
