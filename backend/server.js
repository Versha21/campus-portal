const path = require("path");
const express = require("express");
const cors = require("cors");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const noticeRoutes = require("./routes/noticeRoutes");
const eventRoutes = require("./routes/eventRoutes");
const complaintRoutes = require("./routes/complaintRoutes");
const resourceRoutes = require("./routes/resourceRoutes");
const announcementRoutes = require("./routes/announcementRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const profileRoutes = require("./routes/profileRoutes");

const app = express();

app.use(cors());
app.use(express.json());

// API Routes
app.get("/api/health", (_req, res) => {
    res.json({
        success: true,
        message: "Campus Connect API is running",
        data: null
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/profile", profileRoutes);

// Block access to backend folder and dotfiles from static serving
app.use("/backend", (_req, res) => {
    res.status(404).json({ success: false, message: "Not found", data: null });
});

const frontendDir = path.join(__dirname, "..");
app.use(express.static(frontendDir, { dotfiles: "ignore" }));

// 404 handler for API routes
app.use("/api", notFound);

// Fallback for non-API routes -> index.html
app.get("/{*path}", (_req, res) => {
    res.sendFile(path.join(frontendDir, "index.html"));
});

// Central error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
};

startServer();
