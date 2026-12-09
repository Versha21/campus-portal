const express = require("express");
const {
    getNotices,
    getNoticeById,
    createNotice,
    updateNotice,
    deleteNotice
} = require("../controllers/noticeController");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const { validateQueryStrings } = require("../middleware/validateMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", validateQueryStrings, getNotices);
router.get("/:id", getNoticeById);
router.post("/", adminOnly, createNotice);
router.put("/:id", adminOnly, updateNotice);
router.delete("/:id", adminOnly, deleteNotice);

module.exports = router;
