const express = require("express");
const wrapAsync = require("../utils/wrapAsync");
const router = express.Router();
const User = require("../models/user.js");
const passport = require("passport");
const rateLimit = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");
const Redis = require("ioredis");
const {saveRedirectUrl} = require("../middleware.js");

const userController =require("../contollers/users.js");

const redisClient = new Redis(process.env.REDIS_URL || "redis://localhost:6379");

// Strict limiter for auth routes — protects against brute-force login/signup attempts
// Uses the shared Redis store so the count is correct across all load-balanced replicas
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,                  // 10 attempts per IP per window (shared across all replicas)
  standardHeaders: true,
  legacyHeaders: false,
  message: "Too many login/signup attempts, please try again after 15 minutes.",
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
    prefix: "rl-auth:",
  }),
});

router.route("/signup")
 .get(userController.renderSignupForm)
 .post(authLimiter, wrapAsync(userController.signup)
);


router.route("/login")
 .get(userController.renderLoginForm)
 .post(authLimiter, saveRedirectUrl,
    passport.authenticate("local",{
        failureRedirect:"/login",
        failureFlash:true,
    }),
   userController.login
);


router.get("/logout",userController.logout);

module.exports =  router;