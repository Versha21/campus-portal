const dns = require("dns");
const mongoose = require("mongoose");

const FALLBACK_DNS_SERVERS = ["8.8.8.8", "1.1.1.1"];

const connectDB = async () => {
    const uri = process.env.MONGO_URI;

    if (!uri || typeof uri !== "string" || !uri.trim()) {
        console.error("MongoDB connection failed: MONGO_URI is not set in environment variables.");
        process.exit(1);
    }

    const trimmedUri = uri.trim();

    try {
        await mongoose.connect(trimmedUri);
        console.log("MongoDB connected");
    } catch (error) {
        const isSrvDnsError =
            trimmedUri.startsWith("mongodb+srv://") &&
            (error.syscall === "querySrv" || /querySrv/i.test(error.message));

        if (isSrvDnsError) {
            try {
                // Retry with public DNS servers when local/system resolver rejects SRV lookups
                dns.setServers(FALLBACK_DNS_SERVERS);
                await mongoose.connect(trimmedUri);
                console.log("MongoDB connected");
                return;
            } catch (retryError) {
                console.error("MongoDB connection failed:", retryError.message);
                process.exit(1);
            }
        }

        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    }
};

module.exports = connectDB;
