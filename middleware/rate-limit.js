const rateLimit = require("express-rate-limit");

const fifteenMinutes = 15 * 60 * 1000;

// Lecture publique (liste, detail, meilleurs livres)
exports.readLimiter = rateLimit({ windowMs: fifteenMinutes, limit: 300 });
// Creation / modification (upload + traitement d'image, couteux)
exports.writeLimiter = rateLimit({ windowMs: fifteenMinutes, limit: 30 });
exports.deleteLimiter = rateLimit({ windowMs: fifteenMinutes, limit: 20 });
exports.ratingLimiter = rateLimit({ windowMs: fifteenMinutes, limit: 30 });
exports.loginLimiter = rateLimit({ windowMs: fifteenMinutes, limit: 5 });
exports.signupLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10 });
