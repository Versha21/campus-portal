const notFound = (req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`,
        data: null
    });
};

const errorHandler = (err, req, res, _next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal server error";

    if (err.name === "ValidationError") {
        statusCode = 400;
        const errors = Object.values(err.errors).map((e) => e.message);
        message = errors.join(", ");
    } else if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyValue || {})[0] || "Field";
        message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
    } else if (err.name === "CastError") {
        statusCode = 400;
        message = `Invalid ${err.path || "resource"} ID format`;
    } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Invalid or expired token";
    } else if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON payload";
    }

    if (statusCode >= 500) {
        console.error("Server error:", err.message);
    }

    res.status(statusCode).json({
        success: false,
        message,
        data: null
    });
};

module.exports = { notFound, errorHandler };
