const express = require("express");
const {
    getEvents,
    getMyRegistrations,
    createEvent,
    updateEvent,
    deleteEvent,
    registerForEvent,
    unregisterFromEvent
} = require("../controllers/eventController");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const { validateQueryStrings } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", validateQueryStrings, getEvents);
router.get("/my-registrations", getMyRegistrations);
router.post("/", adminOnly, createEvent);
router.put("/:id", adminOnly, updateEvent);
router.delete("/:id", adminOnly, deleteEvent);
router.post("/:id/register", registerForEvent);
router.delete("/:id/register", unregisterFromEvent);

module.exports = router;
