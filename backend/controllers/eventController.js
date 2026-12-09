const Event = require("../models/Event");
const EventRegistration = require("../models/EventRegistration");
const { isNonEmptyString, isStrictString } = require("../middleware/validateMiddleware");

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const formatEventResponse = (eventDoc, registeredSet = new Set()) => {
    const obj = eventDoc.toObject ? eventDoc.toObject() : eventDoc;
    const remainingSeats = Math.max(0, (obj.seats || 0) - (obj.registeredCount || 0));
    return {
        ...obj,
        remainingSeats,
        isRegistered: registeredSet.has(String(obj._id))
    };
};

const getEvents = async (req, res, next) => {
    try {
        const { category, search } = req.query;
        const filter = {};

        if (category !== undefined) {
            if (!isStrictString(category)) {
                return res.status(400).json({ success: false, message: "Invalid category filter", data: null });
            }
            if (category.trim() && category.trim() !== "All") {
                filter.category = category.trim();
            }
        }

        if (search !== undefined) {
            if (!isStrictString(search)) {
                return res.status(400).json({ success: false, message: "Invalid search filter", data: null });
            }
            if (search.trim()) {
                const regex = new RegExp(escapeRegex(search.trim()), "i");
                filter.$or = [{ title: regex }, { description: regex }];
            }
        }

        const [events, myRegs] = await Promise.all([
            Event.find(filter).sort({ createdAt: 1 }),
            EventRegistration.find({ user: req.user._id }).select("event")
        ]);

        const registeredSet = new Set(myRegs.map((r) => String(r.event)));
        const data = events.map((ev) => formatEventResponse(ev, registeredSet));

        res.json({
            success: true,
            message: "Events fetched successfully",
            data
        });
    } catch (error) {
        next(error);
    }
};

const getMyRegistrations = async (req, res, next) => {
    try {
        const registrations = await EventRegistration.find({ user: req.user._id })
            .populate("event")
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            message: "My event registrations fetched successfully",
            data: registrations
        });
    } catch (error) {
        next(error);
    }
};

const createEvent = async (req, res, next) => {
    try {
        const { eventCode, icon, title, category, date, time, place, description, seats } = req.body || {};

        if (
            !isNonEmptyString(eventCode) ||
            !isNonEmptyString(title) ||
            !isNonEmptyString(category) ||
            !isNonEmptyString(date) ||
            !isNonEmptyString(time) ||
            !isNonEmptyString(place) ||
            !isNonEmptyString(description)
        ) {
            return res.status(400).json({
                success: false,
                message: "All event fields are required",
                data: null
            });
        }

        const seatNum = Number(seats);
        if (!Number.isInteger(seatNum) || seatNum < 1) {
            return res.status(400).json({
                success: false,
                message: "Seats must be a positive integer",
                data: null
            });
        }

        const event = await Event.create({
            eventCode: eventCode.trim().toUpperCase(),
            icon: isNonEmptyString(icon) ? icon.trim() : "📅",
            title: title.trim(),
            category: category.trim(),
            date: date.trim(),
            time: time.trim(),
            place: place.trim(),
            description: description.trim(),
            seats: seatNum,
            registeredCount: 0
        });

        res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: formatEventResponse(event)
        });
    } catch (error) {
        next(error);
    }
};

const updateEvent = async (req, res, next) => {
    try {
        const existing = await Event.findById(req.params.id);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
                data: null
            });
        }

        const { eventCode, icon, title, category, date, time, place, description, seats } = req.body || {};
        const updates = {};

        if (eventCode !== undefined) {
            if (!isNonEmptyString(eventCode)) {
                return res.status(400).json({ success: false, message: "Event code cannot be empty", data: null });
            }
            updates.eventCode = eventCode.trim().toUpperCase();
        }
        if (icon !== undefined && isStrictString(icon)) {
            updates.icon = icon.trim() || "📅";
        }
        if (title !== undefined) {
            if (!isNonEmptyString(title)) {
                return res.status(400).json({ success: false, message: "Title cannot be empty", data: null });
            }
            updates.title = title.trim();
        }
        if (category !== undefined) {
            if (!isNonEmptyString(category)) {
                return res.status(400).json({ success: false, message: "Category cannot be empty", data: null });
            }
            updates.category = category.trim();
        }
        if (date !== undefined && isNonEmptyString(date)) updates.date = date.trim();
        if (time !== undefined && isNonEmptyString(time)) updates.time = time.trim();
        if (place !== undefined && isNonEmptyString(place)) updates.place = place.trim();
        if (description !== undefined && isNonEmptyString(description)) updates.description = description.trim();

        if (seats !== undefined) {
            const seatNum = Number(seats);
            if (!Number.isInteger(seatNum) || seatNum < existing.registeredCount || seatNum < 1) {
                return res.status(400).json({
                    success: false,
                    message: `Seats must be at least ${Math.max(1, existing.registeredCount)}`,
                    data: null
                });
            }
            updates.seats = seatNum;
        }

        const updated = await Event.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true
        });

        res.json({
            success: true,
            message: "Event updated successfully",
            data: formatEventResponse(updated)
        });
    } catch (error) {
        next(error);
    }
};

const deleteEvent = async (req, res, next) => {
    try {
        const event = await Event.findByIdAndDelete(req.params.id);
        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
                data: null
            });
        }

        await EventRegistration.deleteMany({ event: event._id });

        res.json({
            success: true,
            message: "Event deleted successfully",
            data: null
        });
    } catch (error) {
        next(error);
    }
};

const registerForEvent = async (req, res, next) => {
    try {
        const eventId = req.params.id;
        const userId = req.user._id;

        const existingReg = await EventRegistration.findOne({ event: eventId, user: userId });
        if (existingReg) {
            return res.status(409).json({
                success: false,
                message: "You are already registered for this event",
                data: null
            });
        }

        const updatedEvent = await Event.findOneAndUpdate(
            {
                _id: eventId,
                $expr: { $lt: ["$registeredCount", "$seats"] }
            },
            { $inc: { registeredCount: 1 } },
            { new: true }
        );

        if (!updatedEvent) {
            const eventExists = await Event.findById(eventId);
            if (!eventExists) {
                return res.status(404).json({
                    success: false,
                    message: "Event not found",
                    data: null
                });
            }
            return res.status(400).json({
                success: false,
                message: "Event is full. No seats remaining.",
                data: null
            });
        }

        try {
            await EventRegistration.create({ event: eventId, user: userId });
        } catch (regError) {
            await Event.findByIdAndUpdate(eventId, { $inc: { registeredCount: -1 } });
            if (regError.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "You are already registered for this event",
                    data: null
                });
            }
            throw regError;
        }

        const remainingSeats = Math.max(0, updatedEvent.seats - updatedEvent.registeredCount);

        res.status(201).json({
            success: true,
            message: "Registered for event successfully",
            data: {
                event: formatEventResponse(updatedEvent, new Set([String(updatedEvent._id)])),
                remainingSeats
            }
        });
    } catch (error) {
        next(error);
    }
};

const unregisterFromEvent = async (req, res, next) => {
    try {
        const eventId = req.params.id;
        const userId = req.user._id;

        const deleted = await EventRegistration.findOneAndDelete({ event: eventId, user: userId });
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "You are not registered for this event",
                data: null
            });
        }

        const updatedEvent = await Event.findOneAndUpdate(
            { _id: eventId, registeredCount: { $gt: 0 } },
            { $inc: { registeredCount: -1 } },
            { new: true }
        ) || await Event.findById(eventId);

        const remainingSeats = updatedEvent
            ? Math.max(0, updatedEvent.seats - updatedEvent.registeredCount)
            : 0;

        res.json({
            success: true,
            message: "Registration cancelled",
            data: {
                event: updatedEvent ? formatEventResponse(updatedEvent) : null,
                remainingSeats
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getEvents,
    getMyRegistrations,
    createEvent,
    updateEvent,
    deleteEvent,
    registerForEvent,
    unregisterFromEvent
};
