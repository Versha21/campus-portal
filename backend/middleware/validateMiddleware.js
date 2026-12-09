const rateLimit = require("express-rate-limit");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isStrictString = (val) => typeof val === "string";

const isNonEmptyString = (val) => typeof val === "string" && val.trim().length > 0;

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many authentication attempts. Please try again later.",
        data: null
    }
});

const validateRegister = (req, res, next) => {
    const { name, email, password, department, year, phone } = req.body || {};

    if (!isNonEmptyString(name) || !isNonEmptyString(email) || !isStrictString(password)) {
        return res.status(400).json({
            success: false,
            message: "Name, email, and password are required and must be valid text",
            data: null
        });
    }

    if (
        (department !== undefined && !isStrictString(department)) ||
        (year !== undefined && !isStrictString(year)) ||
        (phone !== undefined && !isStrictString(phone))
    ) {
        return res.status(400).json({
            success: false,
            message: "Profile fields must be valid text",
            data: null
        });
    }

    if (!EMAIL_REGEX.test(email.trim())) {
        return res.status(400).json({
            success: false,
            message: "Please provide a valid email address",
            data: null
        });
    }

    if (password.length < 6) {
        return res.status(400).json({
            success: false,
            message: "Password must be at least 6 characters",
            data: null
        });
    }

    next();
};

const validateLogin = (req, res, next) => {
    const { email, password } = req.body || {};

    if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required and must be valid text",
            data: null
        });
    }

    if (!EMAIL_REGEX.test(email.trim())) {
        return res.status(400).json({
            success: false,
            message: "Please provide a valid email address",
            data: null
        });
    }

    next();
};

const validateQueryStrings = (req, res, next) => {
    for (const [key, value] of Object.entries(req.query || {})) {
        if (typeof value !== "string") {
            return res.status(400).json({
                success: false,
                message: `Invalid query parameter: ${key}`,
                data: null
            });
        }
    }
    next();
};

module.exports = {
    EMAIL_REGEX,
    isStrictString,
    isNonEmptyString,
    authLimiter,
    validateRegister,
    validateLogin,
    validateQueryStrings
};
