const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const supabase = require('../config/supabase');
const { z } = require('zod');

const profileSchema = z.object({
  name: z.string().min(2).optional(),
  age: z.number().min(18).max(100).optional(),
  gender: z.string().optional(),
  job: z.string().optional(),
  city: z.string().optional(),
  mobile: z.string().optional(),
});

// Calculate completion percentage based on 5 main fields (20% each)
const calculateCompletion = (profile) => {
  let score = 0;
  if (profile.name && profile.name.trim() !== '') score += 20;
  if (profile.age) score += 20;
  if (profile.job && profile.job.trim() !== '') score += 20;
  if (profile.city && profile.city.trim() !== '') score += 20;
  if (profile.mobile && profile.mobile.trim() !== '') score += 20;
  return score;
};

// @route   GET /api/profile
// @desc    Get current user's profile
router.get('/', auth, async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ message: "Supabase not configured" });

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', req.user.userId)
      .single();

    if (error) throw error;
    res.json(profile);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/profile
// @desc    Update profile
router.put('/', auth, async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ message: "Supabase not configured" });
    
    const validatedData = profileSchema.parse(req.body);
    
    // First get existing profile to merge data
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', req.user.userId)
      .single();

    const mergedProfile = { ...existingProfile, ...validatedData };
    const completion_percentage = calculateCompletion(mergedProfile);

    const { data: updatedProfile, error } = await supabase
      .from('profiles')
      .update({ ...validatedData, completion_percentage, updated_at: new Date().toISOString() })
      .eq('user_id', req.user.userId)
      .select()
      .single();

    if (error) throw error;
    
    res.json(updatedProfile);
  } catch (err) {
     if (err instanceof z.ZodError) {
      return res.status(400).json({ message: 'Invalid input data', errors: err.errors });
    }
    console.error(err);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
