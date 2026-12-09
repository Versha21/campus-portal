const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
            index: true
        },
        icon: {
            type: String,
            trim: true,
            default: "🔔"
        },
        title: {
            type: String,
            required: [true, "Notification title is required"],
            trim: true,
            maxlength: [160, "Title cannot exceed 160 characters"]
        },
        text: {
            type: String,
            required: [true, "Notification text is required"],
            trim: true
        },
        readBy: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ]
    },
    {
        timestamps: true
    }
);

notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
