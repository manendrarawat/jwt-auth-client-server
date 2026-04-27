const express = require("express");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const verifyToken = require("../middleware/verifyToken");
const redisClient = require("../lib/redis");

const router = express.Router();

const users = [
  {
    email: "demo@example.com",
    password: bcrypt.hashSync(
      "password123",
      10
    )
  }
]; // demo DB
const products = [
  { id: 1, name: "MacBook Pro", price: 1999 },
  { id: 2, name: "iPhone 16", price: 999 },
  { id: 3, name: "AirPods Pro", price: 249 }
];
const refreshTokenTtlSeconds =
  60 * 60 * 24 * 7;

const csrfCookieOptions = {
  httpOnly: false,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax"
};

const validateCsrfToken = (
  req,
  res,
  next
) => {
  const csrfCookie =
    req.cookies.csrfToken;
  const csrfHeader =
    req.get("x-csrf-token");

  if (
    !csrfCookie ||
    !csrfHeader ||
    csrfCookie !== csrfHeader
  ) {
    return res.status(403).json({
      message: "Invalid CSRF token"
    });
  }

  next();
};


// Generate tokens
const generateAccessToken = (user) =>
  jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: "15m"
  });

const generateRefreshToken = (user) =>
  jwt.sign(user, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: "7d"
  });

const getRefreshTokenKey = (token) =>
  `refresh:${token}`;


// REGISTER
router.post("/register", async (req, res) => {
  const { email, password } = req.body;

  const hashedPassword =
    await bcrypt.hash(password, 10);

  users.push({
    email,
    password: hashedPassword
  });

  res.json({ message: "User registered" });
});


// LOGIN
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const user = users.find((u) => u.email === email);

  const isValidPassword =
    user &&
    (await bcrypt.compare(
      password,
      user.password
    ));

  if (!isValidPassword) {
    return res.status(401).json({
      message: "Invalid credentials"
    });
  }

  const accessToken = generateAccessToken({ email });
  const refreshToken = generateRefreshToken({ email });
  const csrfToken =
    crypto.randomBytes(32).toString("hex");

  await redisClient.set(
    getRefreshTokenKey(refreshToken),
    email,
    { EX: refreshTokenTtlSeconds }
  );

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
  });
  res.cookie(
    "csrfToken",
    csrfToken,
    csrfCookieOptions
  );

  res.json({
    accessToken,
    user: { email }
  });
});


// REFRESH TOKEN
router.post(
  "/refresh-token",
  validateCsrfToken,
  async (req, res) => {
  const token = req.cookies.refreshToken;

  if (!token) return res.sendStatus(401);

  const storedUser = await redisClient.get(
    getRefreshTokenKey(token)
  );

  if (!storedUser)
    return res.sendStatus(403);

  jwt.verify(
    token,
    process.env.REFRESH_TOKEN_SECRET,
    async (err, user) => {
      if (err) return res.sendStatus(403);

      await redisClient.del(
        getRefreshTokenKey(token)
      );

      // ✅ generate new tokens
      const accessToken = generateAccessToken({
        email: user.email
      });

      const newRefreshToken = generateRefreshToken({
        email: user.email
      });
      const csrfToken =
        crypto.randomBytes(32).toString("hex");

      await redisClient.set(
        getRefreshTokenKey(newRefreshToken),
        user.email,
        { EX: refreshTokenTtlSeconds }
      );

      // ✅ send new refresh token cookie
      res.cookie("refreshToken", newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
      });
      res.cookie(
        "csrfToken",
        csrfToken,
        csrfCookieOptions
      );

      // ✅ return new access token
      res.json({ accessToken });
    }
  );
});


// LOGOUT
router.post(
  "/logout",
  validateCsrfToken,
  async (req, res) => {
  const token = req.cookies.refreshToken;

  if (token) {
    await redisClient.del(
      getRefreshTokenKey(token)
    );
  }

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
  });
  res.clearCookie(
    "csrfToken",
    csrfCookieOptions
  );

  res.json({ message: "Logged out" });
});

router.get(
  "/products",
  verifyToken,
  (req, res) => {
    res.json({
      products,
      user: req.user.email
    });
  }
);


module.exports = router;
