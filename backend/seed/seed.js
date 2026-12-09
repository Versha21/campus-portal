const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Notice = require("../models/Notice");
const Event = require("../models/Event");
const EventRegistration = require("../models/EventRegistration");
const Complaint = require("../models/Complaint");
const Resource = require("../models/Resource");
const Announcement = require("../models/Announcement");
const Notification = require("../models/Notification");

const seedNotices = [
    {
        icon: "📚",
        title: "Mid-Semester Examination Schedule",
        category: "Exam",
        date: "Sep 08, 2026",
        text: "The mid-semester examination schedule has been released. Students are requested to check the timetable and prepare accordingly."
    },
    {
        icon: "📢",
        title: "Library Timing Extended",
        category: "General",
        date: "Sep 07, 2026",
        text: "The central library will now remain open until 9:00 PM on weekdays for students."
    },
    {
        icon: "🎓",
        title: "Assignment Submission Deadline",
        category: "Academic",
        date: "Sep 06, 2026",
        text: "All pending assignments must be submitted through the student portal before the specified deadline."
    },
    {
        icon: "🎤",
        title: "Annual Tech Fest Registrations Open",
        category: "Events",
        date: "Sep 05, 2026",
        text: "Registrations for the annual technical festival are now open. Participate in workshops and competitions."
    },
    {
        icon: "🚌",
        title: "Transport Route Update",
        category: "General",
        date: "Sep 03, 2026",
        text: "A temporary change has been made to selected campus transport routes."
    },
    {
        icon: "🏫",
        title: "Classroom Allocation Notice",
        category: "Academic",
        date: "Sep 01, 2026",
        text: "Updated classroom allocation details are available in the student portal."
    }
];

const seedEvents = [
    {
        eventCode: "EV101",
        icon: "💻",
        title: "Web Development Workshop",
        category: "Workshop",
        date: "Sep 12",
        time: "10:00 AM",
        place: "Lab 2",
        description: "Learn modern frontend development through a practical hands-on workshop.",
        seats: 80,
        registeredCount: 0
    },
    {
        eventCode: "EV102",
        icon: "🏆",
        title: "Coding Challenge",
        category: "Competition",
        date: "Sep 14",
        time: "2:00 PM",
        place: "Auditorium",
        description: "Compete with students from different departments in a coding challenge.",
        seats: 120,
        registeredCount: 0
    },
    {
        eventCode: "EV103",
        icon: "🎨",
        title: "Cultural Evening",
        category: "Cultural",
        date: "Sep 16",
        time: "6:00 PM",
        place: "Main Ground",
        description: "Enjoy music, dance and performances by students.",
        seats: 300,
        registeredCount: 0
    },
    {
        eventCode: "EV104",
        icon: "⚽",
        title: "Inter College Football",
        category: "Sports",
        date: "Sep 18",
        time: "4:00 PM",
        place: "Sports Ground",
        description: "Inter-college football tournament starting this weekend.",
        seats: 200,
        registeredCount: 0
    },
    {
        eventCode: "EV105",
        icon: "☁️",
        title: "Cloud Computing Seminar",
        category: "Workshop",
        date: "Sep 20",
        time: "11:00 AM",
        place: "Seminar Hall",
        description: "Explore cloud computing concepts, services and career opportunities.",
        seats: 90,
        registeredCount: 0
    },
    {
        eventCode: "EV106",
        icon: "🤖",
        title: "Project Expo",
        category: "Competition",
        date: "Sep 22",
        time: "12:00 PM",
        place: "Innovation Hall",
        description: "Showcase your innovative academic and technical projects.",
        seats: 150,
        registeredCount: 0
    }
];

const seedResources = [
    {
        icon: "📘",
        title: "Study Notes",
        text: "Access subject-wise notes and reference material.",
        action: "Open Notes",
        url: "https://ocw.mit.edu/"
    },
    {
        icon: "📅",
        title: "Academic Calendar",
        text: "View semester dates, holidays and important academic events.",
        action: "Open Calendar",
        url: "https://calendar.google.com/"
    },
    {
        icon: "📝",
        title: "Exam Timetable",
        text: "Quickly check your upcoming examination timetable.",
        action: "View Timetable",
        url: "https://nptel.ac.in/"
    },
    {
        icon: "💻",
        title: "Coding Practice",
        text: "Practice programming and improve your problem-solving skills.",
        action: "Practice Now",
        url: "https://leetcode.com/"
    },
    {
        icon: "🎓",
        title: "Student ERP",
        text: "Access attendance, marks and academic information.",
        action: "Open ERP",
        url: "https://swayam.gov.in/"
    },
    {
        icon: "📂",
        title: "Assignment Portal",
        text: "Submit and track your academic assignments.",
        action: "Open Portal",
        url: "https://classroom.google.com/"
    }
];

const seedAnnouncements = [
    {
        icon: "📢",
        title: "Campus Placement Drive",
        text: "Registration for the upcoming placement drive is now available.",
        date: "Today"
    },
    {
        icon: "🏆",
        title: "Inter College Competition",
        text: "Students can register for the upcoming inter-college technical competition.",
        date: "Yesterday"
    },
    {
        icon: "📚",
        title: "New Study Material Added",
        text: "Additional academic resources have been uploaded for students.",
        date: "Sep 07"
    }
];

const seedNotifications = [
    {
        user: null,
        icon: "📢",
        title: "New Notice",
        text: "Mid-Semester Examination Schedule is available."
    },
    {
        user: null,
        icon: "🎟️",
        title: "Event Registration",
        text: "Web Development Workshop registration is open."
    },
    {
        user: null,
        icon: "📚",
        title: "New Resource",
        text: "New study material has been uploaded."
    }
];

async function runSeed() {
    await connectDB();

    try {
        await Promise.all([
            User.deleteMany({}),
            Notice.deleteMany({}),
            Event.deleteMany({}),
            EventRegistration.deleteMany({}),
            Complaint.deleteMany({}),
            Resource.deleteMany({}),
            Announcement.deleteMany({}),
            Notification.deleteMany({})
        ]);

        const adminUser = await User.create({
            name: "Campus Admin",
            email: "admin@campus.edu",
            password: process.env.SEED_ADMIN_PASSWORD || "admin123",
            role: "admin",
            department: "Administration",
            year: "Staff",
            phone: "9876543210"
        });

        const studentUser = await User.create({
            name: "Versha Dewangan",
            email: "student@campus.edu",
            password: process.env.SEED_STUDENT_PASSWORD || "123456",
            role: "student",
            department: "Computer Science",
            year: "2nd Year (4th Sem)",
            phone: "9876501234"
        });

        await Notice.insertMany(
            seedNotices.map((n) => ({
                ...n,
                createdBy: adminUser._id
            }))
        );

        await Event.insertMany(seedEvents);
        await Resource.insertMany(seedResources);
        await Announcement.insertMany(seedAnnouncements);
        await Notification.insertMany(seedNotifications);

        await Complaint.create([
            {
                complaintCode: "CMP-2418",
                user: studentUser._id,
                title: "Wi-Fi not working in Block A",
                category: "Wi-Fi",
                description: "Internet connection is unavailable.",
                status: "In Progress",
                adminRemark: "Network team inspecting router on 2nd floor."
            },
            {
                complaintCode: "CMP-2294",
                user: studentUser._id,
                title: "Library AC issue",
                category: "Library",
                description: "Air conditioning problem in reading room.",
                status: "Pending",
                adminRemark: ""
            }
        ]);

        console.log("Database seeded successfully!");
    } catch (error) {
        console.error("Seed failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close();
    }
}

runSeed();
