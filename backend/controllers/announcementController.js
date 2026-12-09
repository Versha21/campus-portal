const Announcement = require("../models/Announcement");
const { isNonEmptyString, isStrictString } = require("../middleware/validateMiddleware");

const formatDisplayDate = (date = new Date()) =>
    date.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit"
    });

const getAnnouncements = async (_req, res, next) => {
    try {
        const announcements = await Announcement.find({}).sort({ createdAt: -1 });
        res.json({
            success: true,
            message: "Announcements fetched successfully",
            data: announcements
        });
    } catch (error) {
        next(error);
    }
};

const createAnnouncement = async (req, res, next) => {
    try {
        const { icon, title, text, date } = req.body || {};

        if (!isNonEmptyString(title) || !isNonEmptyString(text)) {
            return res.status(400).json({
                success: false,
                message: "Title and text are required",
                data: null
            });
        }

        const announcement = await Announcement.create({
            icon: isNonEmptyString(icon) ? icon.trim() : "📢",
            title: title.trim(),
            text: text.trim(),
            date: isNonEmptyString(date) ? date.trim() : formatDisplayDate()
        });

        res.status(201).json({
            success: true,
            message: "Announcement created successfully",
            data: announcement
        });
    } catch (error) {
        next(error);
    }
};

const updateAnnouncement = async (req, res, next) => {
    try {
        const { icon, title, text, date } = req.body || {};
        const updates = {};

        if (icon !== undefined && isStrictString(icon)) updates.icon = icon.trim() || "📢";
        if (title !== undefined) {
            if (!isNonEmptyString(title)) {
                return res.status(400).json({ success: false, message: "Title cannot be empty", data: null });
            }
            updates.title = title.trim();
        }
        if (text !== undefined) {
            if (!isNonEmptyString(text)) {
                return res.status(400).json({ success: false, message: "Text cannot be empty", data: null });
            }
            updates.text = text.trim();
        }
        if (date !== undefined && isStrictString(date)) {
            updates.date = date.trim();
        }

        const announcement = await Announcement.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true
        });

        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: "Announcement not found",
                data: null
            });
        }

        res.json({
            success: true,
            message: "Announcement updated successfully",
            data: announcement
        });
    } catch (error) {
        next(error);
    }
};

const deleteAnnouncement = async (req, res, next) => {
    try {
        const announcement = await Announcement.findByIdAndDelete(req.params.id);
        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: "Announcement not found",
                data: null
            });
        }

        res.json({
            success: true,
            message: "Announcement deleted successfully",
            data: null
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAnnouncements,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement
};
