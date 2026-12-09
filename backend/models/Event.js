const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
    {
        eventCode: {
            type: String,
            required: [true, "Event code is required"],
            unique: true,
            trim: true,
            uppercase: true
        },
        icon: {
            type: String,
            trim: true,
            default: "📅"
        },
        title: {
            type: String,
            required: [true, "Event title is required"],
            trim: true,
            maxlength: [160, "Title cannot exceed 160 characters"]
        },
        category: {
            type: String,
            required: [true, "Event category is required"],
            enum: {
                values: ["Workshop", "Competition", "Cultural", "Sports"],
                message: "Category must be Workshop, Competition, Cultural, or Sports"
            },
            index: true
        },
        date: {
            type: String,
            required: [true, "Event date is required"],
            trim: true
        },
        time: {
            type: String,
            required: [true, "Event time is required"],
            trim: true
        },
        place: {
            type: String,
            required: [true, "Event place is required"],
            trim: true
        },
        description: {
            type: String,
            required: [true, "Event description is required"],
            trim: true
        },
        seats: {
            type: Number,
            required: [true, "Seat capacity is required"],
            min: [1, "Seats must be at least 1"]
        },
        registeredCount: {
            type: Number,
            default: 0,
            min: [0, "Registered count cannot be negative"]
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Event", eventSchema);
