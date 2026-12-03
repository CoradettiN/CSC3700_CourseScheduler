// server/routes/completions.js
const express = require('express');
const router = express.Router();
const pool = require('../util/database');
const { getCoursesWithPrereqs, replaceCompletions } = require('../util/courseData');
const authenticateToken = require('../util/authenticateToken');

// courses: array in the Section 5 shape, completed: array of ids
const isValidCompletionSet = (courses, completed) => {
    return completed.every(id => {
        const course = courses.find(c => c.id === id);
        return course && course.prerequisites.every(p => completed.includes(p));
    });
};

// GET /api/completions -- the logged-in user's completed course ids
router.get('/completions', authenticateToken, async (req, res) => {
    const userId = req.user.id;
    try {
        const [rows] = await pool.query(
            'SELECT course_id FROM completions WHERE user_id = ? ORDER BY course_id',
            [userId]
        );
        res.json(rows.map(row => row.course_id));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/completions -- replace the logged-in user's completions (body: array of ids)
router.put('/completions', authenticateToken, async (req, res) => {
    const userId = req.user.id;

    if (!Array.isArray(req.body)) {
        return res.status(400).json({ error: 'Body must be an array of course ids' });
    }

    // Drop duplicates so [1, 1] can't hit the primary key
    const completed = [...new Set(req.body)];

    try {
        // Every id must exist and have all its prerequisites in the set
        const courses = await getCoursesWithPrereqs(pool);
        if (!isValidCompletionSet(courses, completed)) {
            return res.status(400).json({
                error: 'Invalid completions: unknown course or missing prerequisites'
            });
        }

        // Only now do we save anything
        await replaceCompletions(pool, userId, completed);
        res.json([...completed].sort((a, b) => a - b));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;