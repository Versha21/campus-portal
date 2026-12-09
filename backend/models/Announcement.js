const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema(
    {
        icon: {
            type: String,
            trim: true,
            default: "📢"
        },
        title: {
            type: String,
            required: [true, "Announcement title is required"],
            trim: true,
            maxlength: [160, "Title cannot exceed 160 characters"]
        },
        text: {
            type: String,
            required: [true, "Announcement text is required"],
            trim: true
        },
        date: {
            type: String,
            trim: true
        }
    },
    {
        timestamps: true
    }
);

announcementSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Announcement", announcementSchema);
