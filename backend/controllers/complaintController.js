const Complaint = require("../models/Complaint");
const Notification = require("../models/Notification");
const { isNonEmptyString, isStrictString } = require("../middleware/validateMiddleware");

const createComplaint = async (req, res, next) => {
    try {
        const { title, category, description } = req.body || {};

        if (!isNonEmptyString(title) || !isNonEmptyString(category) || !isNonEmptyString(description)) {
            return res.status(400).json({
                success: false,
                message: "Title, category, and description are required",
                data: null
            });
        }

        const complaint = await Complaint.create({
            user: req.user._id,
            title: title.trim(),
            category: category.trim(),
            description: description.trim()
        });

        res.status(201).json({
            success: true,
            message: `Complaint ${complaint.complaintCode} submitted successfully`,
            data: complaint
        });
    } catch (error) {
        next(error);
    }
};

const getMyComplaints = async (req, res, next) => {
    try {
        const complaints = await Complaint.find({ user: req.user._id }).sort({ createdAt: -1 });
        res.json({
            success: true,
            message: "Your complaints fetched successfully",
            data: complaints
        });
    } catch (error) {
        next(error);
    }
};

const getAllComplaints = async (req, res, next) => {
    try {
        const complaints = await Complaint.find({})
            .populate("user", "name email department year")
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            message: "All complaints fetched successfully",
            data: complaints
        });
    } catch (error) {
        next(error);
    }
};

const updateComplaintStatus = async (req, res, next) => {
    try {
        const { status, adminRemark } = req.body || {};

        if (!isNonEmptyString(status)) {
            return res.status(400).json({
                success: false,
                message: "Status is required",
                data: null
            });
        }

        const updates = { status: status.trim() };
        if (adminRemark !== undefined) {
            if (!isStrictString(adminRemark)) {
                return res.status(400).json({
                    success: false,
                    message: "Admin remark must be text",
                    data: null
                });
            }
            updates.adminRemark = adminRemark.trim();
        }

        const complaint = await Complaint.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true
        }).populate("user", "name email department year");

        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: "Complaint not found",
                data: null
            });
        }

        if (complaint.user?._id) {
            await Notification.create({
                user: complaint.user._id,
                icon: "🛠️",
                title: `Complaint ${complaint.complaintCode} Updated`,
                text: `Status changed to ${complaint.status}${complaint.adminRemark ? `: ${complaint.adminRemark}` : "."}`
            });
        }

        res.json({
            success: true,
            message: "Complaint status updated",
            data: complaint
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createComplaint,
    getMyComplaints,
    getAllComplaints,
    updateComplaintStatus
};
