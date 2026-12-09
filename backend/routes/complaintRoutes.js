const express = require("express");
const {
    createComplaint,
    getMyComplaints,
    getAllComplaints,
    updateComplaintStatus
} = require("../controllers/complaintController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.post("/", createComplaint);
router.get("/mine", getMyComplaints);
router.get("/", adminOnly, getAllComplaints);
router.patch("/:id/status", adminOnly, updateComplaintStatus);

module.exports = router;
