const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema(
    {
        complaintCode: {
            type: String,
            unique: true,
            trim: true
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "User reference is required"],
            index: true
        },
        title: {
            type: String,
            required: [true, "Complaint title is required"],
            trim: true,
            maxlength: [160, "Title cannot exceed 160 characters"]
        },
        category: {
            type: String,
            required: [true, "Complaint category is required"],
            enum: {
                values: ["Infrastructure", "Hostel", "Wi-Fi", "Library", "Academic", "Other"],
                message: "Invalid complaint category"
            }
        },
        description: {
            type: String,
            required: [true, "Complaint description is required"],
            trim: true
        },
        status: {
            type: String,
            enum: {
                values: ["Pending", "In Progress", "Resolved"],
                message: "Status must be Pending, In Progress, or Resolved"
            },
            default: "Pending",
            index: true
        },
        adminRemark: {
            type: String,
            trim: true,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

complaintSchema.pre("save", function () {
    if (!this.complaintCode) {
        const suffix = String(Date.now()).slice(-6);
        const rand = Math.floor(10 + Math.random() * 90);
        this.complaintCode = `CMP-${suffix}${rand}`;
    }
});

module.exports = mongoose.model("Complaint", complaintSchema);
