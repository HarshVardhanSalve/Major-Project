if(process.env.NODE_ENV != "production"){
  require("dotenv").config();
}

const express = require("express");
const app = express();
app.set("trust proxy", 1); // trust first proxy (needed behind Nginx/load balancer)

const mongoose = require("mongoose");

const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const rateLimit = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");
const Redis = require("ioredis");

const redisClient = new Redis(process.env.REDIS_URL || "redis://localhost:6379");

redisClient.on("error", (err) => {
  console.log("❌ Redis Connection Error:");
  console.log(err);
});

const ExpressError = require("./utils/ExpressError.js");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");

const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

const dbUrl = process.env.ATLASDB_URL;
const sessionSecret = process.env.SECRET;

if (!dbUrl) {
  throw new Error("ATLASDB_URL is required");
}

if (!sessionSecret) {
  throw new Error("SECRET is required");
}

// ======================
// MongoDB Connection
// ======================

async function main() {
  try {
    await mongoose.connect(dbUrl, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("✅ MongoDB Connected Successfully");
  } catch (err) {
    console.error("❌ MongoDB Connection Error:");
    console.error(err);
    process.exit(1);
  }
}

// ======================
// Express Setup
// ======================

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));

app.engine("ejs", ejsMate);

app.use(express.static(path.join(__dirname, "/public")));

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// ======================
// Session Store
// ======================

const store = MongoStore.create({
  mongoUrl: dbUrl,
  crypto: {
    secret: sessionSecret,
  },
  touchAfter: 24 * 3600,
});

store.on("error", (err) => {
  console.log("❌ Error in Mongo Session Store");
  console.log(err);
});

const sessionOptions = {
  store,
  secret: sessionSecret,
  resave: false,
  saveUninitialized: true,
  cookie: {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
  },
};

app.use(session(sessionOptions));
app.use(flash());

// ======================
// Passport
// ======================

app.use(passport.initialize());
app.use(passport.session());

passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// ======================
// Flash Messages
// ======================

app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currUser = req.user;
  next();
});

// ======================
// Rate Limiting
// ======================

// General limiter applied to every request
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,                 // 200 requests per IP per window (shared across all replicas via Redis)
  standardHeaders: true,
  legacyHeaders: false,
  message: "Too many requests, please try again later.",
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
    prefix: "rl-general:",
  }),
});

app.use(generalLimiter);

// ======================
// Routes
// ======================

app.get("/demouser", async (req, res) => {
  let fakeUser = new User({
    email: "student@gmail.com",
    username: "delta-student",
  });

  let registeredUser = await User.register(
    fakeUser,
    "helloworld"
  );

  res.send(registeredUser);
});

app.get("/", (req, res) => {
    res.render("home.ejs");
});

app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/", userRouter);

// ======================
// Error Handling
// ======================

app.all("*", (req, res, next) => {
  next(new ExpressError(404, "PAGE NOT FOUND"));
});

app.use((err, req, res, next) => {
  let {
    statusCode = 500,
    message = "SOMETHING WENT WRONG!",
  } = err;

  res.status(statusCode).render("error.ejs", {
    message,
  });
});

// ======================
// Server
// ======================

async function startServer() {
  await main();

  const PORT = process.env.PORT || 8083;

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Server is listening on port ${PORT}`);
  });
}

startServer();