const Notice = require("../models/Notice");
const { isNonEmptyString, isStrictString } = require("../middleware/validateMiddleware");

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const formatDisplayDate = (date = new Date()) =>
    date.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric"
    });

const getNotices = async (req, res, next) => {
    try {
        const { category, search } = req.query;
        const filter = {};

        if (category !== undefined) {
            if (!isStrictString(category)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category filter",
                    data: null
                });
            }
            if (category.trim() && category.trim() !== "All") {
                filter.category = category.trim();
            }
        }

        if (search !== undefined) {
            if (!isStrictString(search)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid search filter",
                    data: null
                });
            }
            if (search.trim()) {
                const regex = new RegExp(escapeRegex(search.trim()), "i");
                filter.$or = [{ title: regex }, { text: regex }];
            }
        }

        const notices = await Notice.find(filter).sort({ createdAt: -1 });
        res.json({
            success: true,
            message: "Notices fetched successfully",
            data: notices
        });
    } catch (error) {
        next(error);
    }
};

const getNoticeById = async (req, res, next) => {
    try {
        const notice = await Notice.findById(req.params.id);
        if (!notice) {
            return res.status(404).json({
                success: false,
                message: "Notice not found",
                data: null
            });
        }
        res.json({
            success: true,
            message: "Notice fetched successfully",
            data: notice
        });
    } catch (error) {
        next(error);
    }
};

const createNotice = async (req, res, next) => {
    try {
        const { icon, title, category, text, date } = req.body || {};

        if (!isNonEmptyString(title) || !isNonEmptyString(category) || !isNonEmptyString(text)) {
            return res.status(400).json({
                success: false,
                message: "Title, category, and text are required",
                data: null
            });
        }

        const notice = await Notice.create({
            icon: isNonEmptyString(icon) ? icon.trim() : "📢",
            title: title.trim(),
            category: category.trim(),
            text: text.trim(),
            date: isNonEmptyString(date) ? date.trim() : formatDisplayDate(),
            createdBy: req.user._id
        });

        res.status(201).json({
            success: true,
            message: "Notice created successfully",
            data: notice
        });
    } catch (error) {
        next(error);
    }
};

const updateNotice = async (req, res, next) => {
    try {
        const { icon, title, category, text, date } = req.body || {};
        const updates = {};

        if (icon !== undefined) {
            if (!isStrictString(icon)) {
                return res.status(400).json({ success: false, message: "Invalid icon", data: null });
            }
            updates.icon = icon.trim() || "📢";
        }
        if (title !== undefined) {
            if (!isNonEmptyString(title)) {
                return res.status(400).json({ success: false, message: "Title cannot be empty", data: null });
            }
            updates.title = title.trim();
        }
        if (category !== undefined) {
            if (!isNonEmptyString(category)) {
                return res.status(400).json({ success: false, message: "Category cannot be empty", data: null });
            }
            updates.category = category.trim();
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

        const notice = await Notice.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true
        });

        if (!notice) {
            return res.status(404).json({
                success: false,
                message: "Notice not found",
                data: null
            });
        }

        res.json({
            success: true,
            message: "Notice updated successfully",
            data: notice
        });
    } catch (error) {
        next(error);
    }
};

const deleteNotice = async (req, res, next) => {
    try {
        const notice = await Notice.findByIdAndDelete(req.params.id);
        if (!notice) {
            return res.status(404).json({
                success: false,
                message: "Notice not found",
                data: null
            });
        }

        res.json({
            success: true,
            message: "Notice deleted successfully",
            data: null
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getNotices,
    getNoticeById,
    createNotice,
    updateNotice,
    deleteNotice
};
