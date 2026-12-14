// Vercel entry point: the whole Express app runs as one serverless function.
import { createApp } from "../server/src/app.js";

export default createApp();
