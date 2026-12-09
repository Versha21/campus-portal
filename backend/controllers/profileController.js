const User = require("../models/User");
const { sanitizeUser } = require("./authController");
const { isNonEmptyString, isStrictString } = require("../middleware/validateMiddleware");

const getProfile = async (req, res) => {
    res.json({
        success: true,
        message: "Profile fetched successfully",
        data: {
            user: sanitizeUser(req.user)
        }
    });
};

const updateProfile = async (req, res, next) => {
    try {
        const { name, department, year, phone } = req.body || {};
        const updates = {};

        if (name !== undefined) {
            if (!isNonEmptyString(name) || name.trim().length < 2) {
                return res.status(400).json({
                    success: false,
                    message: "Name must be at least 2 characters",
                    data: null
                });
            }
            updates.name = name.trim();
        }

        if (department !== undefined) {
            if (!isStrictString(department)) {
                return res.status(400).json({ success: false, message: "Department must be text", data: null });
            }
            updates.department = department.trim();
        }

        if (year !== undefined) {
            if (!isStrictString(year)) {
                return res.status(400).json({ success: false, message: "Year must be text", data: null });
            }
            updates.year = year.trim();
        }

        if (phone !== undefined) {
            if (!isStrictString(phone)) {
                return res.status(400).json({ success: false, message: "Phone must be text", data: null });
            }
            updates.phone = phone.trim();
        }

        const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
            new: true,
            runValidators: true
        });

        res.json({
            success: true,
            message: "Profile updated successfully",
            data: {
                user: sanitizeUser(updatedUser)
            }
        });
    } catch (error) {
        next(error);
    }
};

const changePassword = async (req, res, next) => {
    try {
        const { currentPassword, oldPassword, newPassword } = req.body || {};
        const existingPassword = currentPassword !== undefined ? currentPassword : oldPassword;

        if (!isNonEmptyString(existingPassword) || !isNonEmptyString(newPassword)) {
            return res.status(400).json({
                success: false,
                message: "Current password and new password are required",
                data: null
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 6 characters",
                data: null
            });
        }

        const user = await User.findById(req.user._id).select("+password");
        const isMatch = await user.comparePassword(existingPassword);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect",
                data: null
            });
        }

        user.password = newPassword;
        await user.save();

        res.json({
            success: true,
            message: "Password updated successfully",
            data: null
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getProfile,
    updateProfile,
    changePassword
};
