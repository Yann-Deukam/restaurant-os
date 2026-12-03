
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { apiRouter } from "./routes/index.js";
import { errorHandler } from "./middlewares/error-handler.js";

export const app: Express = express();

app.use(helmet());

app.use(
  cors({
    origin: "http://localhost:3000",
  }),
);

app.use(express.json());

app.use("/api/v1", apiRouter);

app.use(errorHandler);
