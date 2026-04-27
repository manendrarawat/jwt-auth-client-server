require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRoutes = require("./routes/authRoutes");
const redisClient = require("./lib/redis");

const app = express();
const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174"
];

app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(
        new Error("Not allowed by CORS")
      );
    },
    credentials: true
  })
);

app.use("/auth", authRoutes);

const startServer = async () => {
  await redisClient.connect();

  app.listen(process.env.PORT, () =>
    console.log("Server running on port 5000")
  );
};

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
