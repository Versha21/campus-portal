const Resource = require("../models/Resource");
const { isNonEmptyString, isStrictString } = require("../middleware/validateMiddleware");

const isValidResourceUrl = (value) => /^https?:\/\/.+/i.test(value.trim());

const getResources = async (_req, res, next) => {
    try {
        const resources = await Resource.find({}).sort({ createdAt: 1 });
        res.json({
            success: true,
            message: "Resources fetched successfully",
            data: resources
        });
    } catch (error) {
        next(error);
    }
};

const createResource = async (req, res, next) => {
    try {
        const { icon, title, text, action, url } = req.body || {};

        if (!isNonEmptyString(title) || !isNonEmptyString(text) || !isNonEmptyString(action) || !isNonEmptyString(url)) {
            return res.status(400).json({
                success: false,
                message: "Title, text, action, and url are required",
                data: null
            });
        }

        if (!isValidResourceUrl(url)) {
            return res.status(400).json({
                success: false,
                message: "URL must start with http:// or https://",
                data: null
            });
        }

        const resource = await Resource.create({
            icon: isNonEmptyString(icon) ? icon.trim() : "📘",
            title: title.trim(),
            text: text.trim(),
            action: action.trim(),
            url: url.trim()
        });

        res.status(201).json({
            success: true,
            message: "Resource created successfully",
            data: resource
        });
    } catch (error) {
        next(error);
    }
};

const updateResource = async (req, res, next) => {
    try {
        const { icon, title, text, action, url } = req.body || {};
        const updates = {};

        if (icon !== undefined && isStrictString(icon)) updates.icon = icon.trim() || "📘";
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
        if (action !== undefined) {
            if (!isNonEmptyString(action)) {
                return res.status(400).json({ success: false, message: "Action cannot be empty", data: null });
            }
            updates.action = action.trim();
        }
        if (url !== undefined) {
            if (!isNonEmptyString(url) || !isValidResourceUrl(url)) {
                return res.status(400).json({ success: false, message: "URL must start with http:// or https://", data: null });
            }
            updates.url = url.trim();
        }

        const resource = await Resource.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true
        });

        if (!resource) {
            return res.status(404).json({
                success: false,
                message: "Resource not found",
                data: null
            });
        }

        res.json({
            success: true,
            message: "Resource updated successfully",
            data: resource
        });
    } catch (error) {
        next(error);
    }
};

const deleteResource = async (req, res, next) => {
    try {
        const resource = await Resource.findByIdAndDelete(req.params.id);
        if (!resource) {
            return res.status(404).json({
                success: false,
                message: "Resource not found",
                data: null
            });
        }

        res.json({
            success: true,
            message: "Resource deleted successfully",
            data: null
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getResources,
    createResource,
    updateResource,
    deleteResource
};
