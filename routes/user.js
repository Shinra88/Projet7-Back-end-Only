const express = require('express');
const router = express.Router();
const userCtrl = require('../controllers/user');
const { loginLimiter, signupLimiter } = require('../middleware/rate-limit');

const validEmail = require('../middleware/valid-email');
const validPass = require('../middleware/valid-pass');

router.post('/signup', signupLimiter, validEmail, validPass, userCtrl.signup);
router.post('/login', loginLimiter, userCtrl.login);

module.exports = router;
