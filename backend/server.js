
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const supabase = require("./supabase");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Backend test route
app.get("/", (req, res) => {
    res.send("AttendX Backend is running!");
});

// Supabase connection test
app.get("/api/health-db", async (req, res) => {
    const { error } = await supabase
        .from("attendance")
        .select("id")
        .limit(1);

    if (error) {
        console.error("Database connection error:", error);
        return res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }

    res.json({
        success: true,
        message: "Supabase connected successfully!"
    });
});


// Mark student attendance
app.post("/api/attendance", async (req, res) => {
    try {
        const {
            name,
            roll_number,
            session_id,
            attendance_time
        } = req.body;

        // Validate required fields
        if (!name || !roll_number || !session_id || !attendance_time) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const { data, error } = await supabase
            .from("attendance")
            .insert([
                {
                    name,
                    roll_number,
                    session_id,
                    attendance_time,
                    status: "Present"
                }
            ])
            .select();

        if (error) {
            if (error.code === "23505") {
                return res.status(409).json({
                    success: false,
                    message: "Attendance already marked for this session"
                });
            }

            console.error("Attendance error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Could not save attendance"
            });
        }

        res.status(201).json({
            success: true,
            message: "Attendance marked successfully",
            data
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
});


 // Fetch attendance records for teacher dashboard
app.get("/api/attendance", async (req, res) => {
    try {
        const { session_id } = req.query;

        if (!session_id) {
            return res.status(400).json({
                success: false,
                message: "Session ID is required"
            });
        }

        const { data, error } = await supabase
            .from("attendance")
            .select("*")
            .eq("session_id", session_id)
            .order("attendance_time", {
                ascending: true
            });

        if (error) {
            console.error("Fetch error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Could not fetch attendance"
            });
        }

        res.json({
            success: true,
            data: data || []
        });

    } catch (err) {
        console.error(err);

        res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`AttendX server running on port ${PORT}`);
});
