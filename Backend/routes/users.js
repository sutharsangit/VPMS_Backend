const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

// @route   GET /api/users/public-hosts
// @desc    Get public host names and departments for self-service kiosk registration
// @access  Public
router.get('/public-hosts', async (req, res) => {
  try {
    const employees = await User.find({ role: 'employee' }).select('name department').sort({ name: 1 });
    res.json(employees);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching hosts', error: error.message });
  }
});

// @route   GET /api/users/employees
// @desc    Get list of employees (for selection during visitor registration)
// @access  Private (Admin & Receptionist)
router.get('/employees', protect, async (req, res) => {
  try {
    const employees = await User.find({ role: 'employee' }).select('-password').sort({ name: 1 });
    res.json(employees);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching employees', error: error.message });
  }
});

// @route   GET /api/users
// @desc    Get all users (Admin only)
// @access  Private (Admin only)
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ role: 1, name: 1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching users', error: error.message });
  }
});

// @route   POST /api/users
// @desc    Create a new user account (Admin only)
// @access  Private (Admin only)
router.post('/', protect, authorize('admin'), async (req, res) => {
  const { name, email, password, role, contact, department } = req.body;

  try {
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'Please enter all required fields' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const user = new User({
      name,
      email,
      password,
      role,
      contact: contact || '',
      department: department || ''
    });

    await user.save();

    res.status(201).json({
      message: 'User account created successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        contact: user.contact,
        department: user.department
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error creating user', error: error.message });
  }
});

// @route   PUT /api/users/:id
// @desc    Update a user account (Admin only)
// @access  Private (Admin only)
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  const { name, email, role, contact, department, password } = req.body;

  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if updating to an existing email
    if (email && email.toLowerCase() !== user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return res.status(400).json({ message: 'User with this email already exists' });
      }
      user.email = email;
    }

    if (name) user.name = name;
    if (role) user.role = role;
    if (contact !== undefined) user.contact = contact;
    if (department !== undefined) user.department = department;
    if (password) user.password = password; // pre-save hook will hash it

    await user.save();

    res.json({
      message: 'User account updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        contact: user.contact,
        department: user.department
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error updating user', error: error.message });
  }
});

// @route   DELETE /api/users/:id
// @desc    Delete user account (Admin only)
// @access  Private (Admin only)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.id === req.user.id) {
      return res.status(400).json({ message: 'Admin cannot delete their own account' });
    }

    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User account deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting user', error: error.message });
  }
});

module.exports = router;
