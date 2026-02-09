// backend/src/server.js
import dotenv from "dotenv";
import mongoose from "mongoose";
import app from "./app.js";
import createDefaultAdmin from "./config/createDefaultAdMIN.js";

dotenv.config();

mongoose
  .connect(process.env.MONGODB_URI, {
    // Connection options for better stability
    maxPoolSize: 10, // Maintain up to 10 socket connections
    serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
    socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
    maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
    family: 4 // Use IPv4, skip trying IPv6
  })
  .then(async () => {
    console.log("MongoDB connected");
    await createDefaultAdmin(); // 👈 IMPORTANT
  })
  .catch((err) => console.error("MongoDB connection error:", err));

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
