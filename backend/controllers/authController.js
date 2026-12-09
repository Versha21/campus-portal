const jwt = require("jsonwebtoken");
const User = require("../models/User");

const signToken = (user) => {
    return jwt.sign(
        {
            id: user._id,
            email: user.email,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );
};

const sanitizeUser = (user) => ({
    _id: user._id,
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department || "",
    year: user.year || "",
    phone: user.phone || "",
    createdAt: user.createdAt
});

const register = async (req, res, next) => {
    try {
        const { name, email, password, department, year, phone } = req.body;
        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered",
                data: null
            });
        }

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password,
            role: "student",
            department: typeof department === "string" ? department.trim() : "",
            year: typeof year === "string" ? year.trim() : "",
            phone: typeof phone === "string" ? phone.trim() : ""
        });

        const token = signToken(user);

        res.status(201).json({
            success: true,
            message: "Registration successful",
            data: {
                token,
                user: sanitizeUser(user)
            }
        });
    } catch (error) {
        next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({ email: normalizedEmail }).select("+password");
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
                data: null
            });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
                data: null
            });
        }

        const token = signToken(user);

        res.json({
            success: true,
            message: "Login successful",
            data: {
                token,
                user: sanitizeUser(user)
            }
        });
    } catch (error) {
        next(error);
    }
};

const getMe = async (req, res) => {
    res.json({
        success: true,
        message: "Authenticated user fetched",
        data: {
            user: sanitizeUser(req.user)
        }
    });
};

module.exports = { register, login, getMe, sanitizeUser };
