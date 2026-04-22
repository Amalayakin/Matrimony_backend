const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const supabase = require('../config/supabase');

// @route   GET /api/matches
// @desc    Search for potential matches
router.get('/', auth, async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ message: "Supabase not configured" });

    // First check if current user is eligible (>= 85% completion)
    const { data: myProfile, error: profileErr } = await supabase
      .from('profiles')
      .select('completion_percentage, gender')
      .eq('user_id', req.user.userId)
      .single();

    if (profileErr) throw profileErr;

    if (myProfile.completion_percentage < 85) {
      return res.status(403).json({ message: 'You must complete at least 85% of your profile to access matches.' });
    }

    const { minAge, maxAge, city, gender, job } = req.query;

    let query = supabase
      .from('profiles')
      .select('*')
      .neq('user_id', req.user.userId); // Don't show self

    if (minAge) query = query.gte('age', minAge);
    if (maxAge) query = query.lte('age', maxAge);
    if (city) query = query.ilike('city', `%${city}%`);
    if (gender) query = query.eq('gender', gender);
    if (job) query = query.ilike('job', `%${job}%`);

    const { data: matches, error } = await query;

    if (error) throw error;
    res.json(matches);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
