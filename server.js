const express = require("express");
const cors = require("cors");
const path = require("path");
const db = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// HOME PAGE
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// GET STUDENTS + SEARCH + CLASS FILTER
app.get("/students", (req, res) => {
    const { search, class_id } = req.query;

    let sql = `
        SELECT
            students.id,
            students.name,
            students.admission_number,
            students.class_id,
            classes.class_name
        FROM students
        JOIN classes
        ON students.class_id = classes.id
        WHERE 1=1
    `;

    let values = [];

    if (search) {
        sql += ` AND (students.name LIKE ? OR students.admission_number LIKE ?)`;
        values.push(`%${search}%`, `%${search}%`);
    }

    if (class_id) {
        sql += ` AND students.class_id = ?`;
        values.push(class_id);
    }

    sql += " ORDER BY students.id ASC";

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Unable to fetch students"
            });
        }

        res.json(result);
    });
});

// GET CLASSES
app.get("/classes", (req, res) => {
    db.query("SELECT * FROM classes", (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Unable to fetch classes"
            });
        }

        res.json(result);
    });
});

// ADD STUDENT
app.post("/students", (req, res) => {
    const { name, admission_number, class_id } = req.body;

    if (typeof name !== "string" || typeof admission_number !== "string" || !name.trim() || !admission_number.trim() || !class_id) {
        return res.status(400).json({
            message: "Valid name, admission number, and class are required"
        });
    }

    const sql = `
        INSERT INTO students
        (name, admission_number, class_id)
        VALUES (?, ?, ?)
    `;

    db.query(
        sql,
        [name.trim(), admission_number.trim(), class_id],
        (err, result) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        message: "Admission number already exists"
                    });
                }
                if (err.code === "ER_NO_REFERENCED_ROW_2") {
                    return res.status(400).json({
                        message: "Invalid class selected"
                    });
                }
                console.error(err);
                return res.status(500).json({
                    message: "Unable to add student"
                });
            }

            res.status(201).json({
                message: "Student added successfully!",
                id: result.insertId
            });
        }
    );
});

// UPDATE STUDENT
app.put("/students/:id", (req, res) => {
    const { name, admission_number, class_id } = req.body;

    if (typeof name !== "string" || typeof admission_number !== "string" || !name.trim() || !admission_number.trim() || !class_id) {
        return res.status(400).json({
            message: "Valid name, admission number, and class are required"
        });
    }

    const sql = `
        UPDATE students
        SET name = ?, admission_number = ?, class_id = ?
        WHERE id = ?
    `;

    db.query(
        sql,
        [name.trim(), admission_number.trim(), class_id, req.params.id],
        (err, result) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        message: "Admission number already exists"
                    });
                }
                if (err.code === "ER_NO_REFERENCED_ROW_2") {
                    return res.status(400).json({
                        message: "Invalid class selected"
                    });
                }
                console.error(err);
                return res.status(500).json({
                    message: "Unable to update student"
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Student not found"
                });
            }

            res.json({
                message: "Student updated successfully!"
            });
        }
    );
});

// DELETE STUDENT
app.delete("/students/:id", (req, res) => {
    db.query(
        "DELETE FROM students WHERE id = ?",
        [req.params.id],
        (err, result) => {
            if (err) {
                console.error(err);
                return res.status(500).json({
                    message: "Unable to delete student"
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: "Student not found"
                });
            }

            res.json({
                message: "Student deleted successfully!"
            });
        }
    );
});
       // GET ALL CLASSES
app.get("/classes", (req, res) => {
  db.query("SELECT * FROM classes", (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Unable to fetch classes" });
    }
    res.json(results);
  });
});
// START SERVER
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
