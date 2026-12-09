const mongoose = require("mongoose");

const resourceSchema = new mongoose.Schema(
    {
        icon: {
            type: String,
            trim: true,
            default: "📘"
        },
        title: {
            type: String,
            required: [true, "Resource title is required"],
            trim: true,
            maxlength: [160, "Title cannot exceed 160 characters"]
        },
        text: {
            type: String,
            required: [true, "Resource description is required"],
            trim: true
        },
        action: {
            type: String,
            required: [true, "Action button text is required"],
            trim: true
        },
        url: {
            type: String,
            required: [true, "Resource URL is required"],
            trim: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Resource", resourceSchema);
