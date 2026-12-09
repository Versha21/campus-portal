const Notification = require("../models/Notification");

const getNotifications = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const notifications = await Notification.find({
            $or: [{ user: null }, { user: userId }]
        }).sort({ createdAt: -1 });

        const data = notifications.map((item) => {
            const obj = item.toObject();
            const isRead = Array.isArray(obj.readBy)
                ? obj.readBy.some((id) => String(id) === String(userId))
                : false;
            delete obj.readBy;
            return {
                ...obj,
                isRead
            };
        });

        res.json({
            success: true,
            message: "Notifications fetched successfully",
            data
        });
    } catch (error) {
        next(error);
    }
};

const markNotificationsRead = async (req, res, next) => {
    try {
        const userId = req.user._id;

        await Notification.updateMany(
            { $or: [{ user: null }, { user: userId }] },
            { $addToSet: { readBy: userId } }
        );

        res.json({
            success: true,
            message: "Notifications marked as read",
            data: null
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getNotifications,
    markNotificationsRead
};
