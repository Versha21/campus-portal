const express = require("express");
const { getNotifications, markNotificationsRead } = require("../controllers/notificationController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getNotifications);
router.post("/mark-read", markNotificationsRead);

module.exports = router;
