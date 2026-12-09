const express = require("express");
const {
    getResources,
    createResource,
    updateResource,
    deleteResource
} = require("../controllers/resourceController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", getResources);
router.post("/", adminOnly, createResource);
router.put("/:id", adminOnly, updateResource);
router.delete("/:id", adminOnly, deleteResource);

module.exports = router;
