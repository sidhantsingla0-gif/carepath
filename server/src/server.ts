import "dotenv/config";
import mongoose from "mongoose";
import app from "./app";

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/carepath";

async function startServer() {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  app.listen(PORT, () => {
    console.log(`Carepath API running at http://localhost:${PORT}`);
  });
}

startServer().catch((error: unknown) => {
  console.error("Could not connect to MongoDB. Check that MongoDB is running and MONGODB_URI is correct.");
  console.error(error);
  process.exitCode = 1;
});