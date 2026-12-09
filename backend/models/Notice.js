const mongoose = require("mongoose");

const noticeSchema = new mongoose.Schema(
    {
        icon: {
            type: String,
            trim: true,
            default: "📢"
        },
        title: {
            type: String,
            required: [true, "Notice title is required"],
            trim: true,
            maxlength: [160, "Title cannot exceed 160 characters"]
        },
        category: {
            type: String,
            required: [true, "Notice category is required"],
            enum: {
                values: ["Academic", "Events", "Exam", "General"],
                message: "Category must be Academic, Events, Exam, or General"
            },
            index: true
        },
        text: {
            type: String,
            required: [true, "Notice text is required"],
            trim: true
        },
        date: {
            type: String,
            trim: true
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        timestamps: true
    }
);

noticeSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Notice", noticeSchema);
