import cors from "cors";
import express from "express";
import { healthRouter } from "./routes/health.js";

const app = express();
const port = 3001;

app.use(
  cors({
    origin: "http://localhost:3000",
  }),
);

app.use(express.json());
app.use("/health", healthRouter);

app.listen(port, () => {
  console.log(`API running at http://localhost:${port}`);
});