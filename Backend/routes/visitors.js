const express = require('express');
const router = express.Router();
const Visitor = require('../models/Visitor');
const Activity = require('../models/Activity');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { 
  validateRegistrationRules, 
  validateCheckInRules, 
  validateCheckOutRules 
} = require('../middleware/rules');

// @route   GET /api/visitors
// @desc    Get all visitor records with search and filtering
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { visitorName, employeeName, date, status, active } = req.query;
    let query = {};

    // Apply active filter (Rule 10: Cancelled visits should not appear in active lists)
    if (active === 'true') {
      query.status = { $in: ['Pending', 'Approved', 'CheckedIn'] };
    } else if (status) {
      query.status = status;
    } else {
      // General view: show everything except cancelled by default, unless requested
      query.status = { $ne: 'Cancelled' };
    }

    // Role-specific constraints: Employees can only view requests destined for them
    if (req.user.role === 'employee') {
      query.employeeToVisit = req.user._id;
    }

    // Visitor Name filter (case-insensitive partial match)
    if (visitorName) {
      query.name = { $regex: visitorName, $options: 'i' };
    }

    // Employee Name filter (requires joining/finding employee first)
    if (employeeName && req.user.role !== 'employee') {
      const matchingEmployees = await User.find({
        role: 'employee',
        name: { $regex: employeeName, $options: 'i' }
      }).select('_id');
      
      const employeeIds = matchingEmployees.map(emp => emp._id);
      query.employeeToVisit = { $in: employeeIds };
    }

    // Visit Date filter (matches midnight date)
    if (date) {
      const searchDate = new Date(date);
      searchDate.setHours(0, 0, 0, 0);
      const nextDay = new Date(searchDate);
      nextDay.setDate(nextDay.getDate() + 1);

      query.date = { $gte: searchDate, $lt: nextDay };
    }

    const visitors = await Visitor.find(query)
      .populate('employeeToVisit', 'name email department contact')
      .sort({ createdAt: -1 });

    res.json(visitors);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching visitors', error: error.message });
  }
});

// @route   POST /api/visitors/kiosk-register
// @desc    Visitor self-registration from kiosk (Public)
// @access  Public
router.post('/kiosk-register', validateRegistrationRules, async (req, res) => {
  const { name, email, phone, employeeToVisit, date, expectedArrivalTime, purpose } = req.body;

  try {
    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);

    const visitor = new Visitor({
      name,
      email,
      phone,
      employeeToVisit,
      date: normalizedDate,
      expectedArrivalTime,
      purpose,
      status: 'Pending'
    });

    await visitor.save();

    // Record Activity using employeeToVisit as the placeholder actor since it's a public self-reg
    const activity = new Activity({
      visitorId: visitor._id,
      action: 'Created',
      performedBy: employeeToVisit
    });
    await activity.save();

    res.status(201).json({
      message: 'Visitor self-registration request submitted successfully',
      visitor
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error during self-registration', error: error.message });
  }
});

// @route   POST /api/visitors
// @desc    Register a new visitor (Receptionist only)
// @access  Private (Receptionist only)
router.post('/', protect, authorize('receptionist'), validateRegistrationRules, async (req, res) => {
  const { name, email, phone, employeeToVisit, date, expectedArrivalTime, purpose } = req.body;

  try {
    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);

    const visitor = new Visitor({
      name,
      email,
      phone,
      employeeToVisit,
      date: normalizedDate,
      expectedArrivalTime,
      purpose,
      status: 'Pending'
    });

    await visitor.save();

    // Record Activity
    const activity = new Activity({
      visitorId: visitor._id,
      action: 'Created',
      performedBy: req.user._id
    });
    await activity.save();

    res.status(201).json({
      message: 'Visitor registered successfully',
      visitor
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error registering visitor', error: error.message });
  }
});

// @route   PUT /api/visitors/:id/status
// @desc    Approve or Reject visitor request (Employee only)
// @access  Private (Employee only)
router.put('/:id/status', protect, authorize('employee'), async (req, res) => {
  const { status, remarks } = req.body;

  try {
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status update. Must be Approved or Rejected' });
    }

    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) {
      return res.status(404).json({ message: 'Visitor request not found' });
    }

    // Verify this employee is the designated host
    if (visitor.employeeToVisit.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to approve/reject requests for other employees' });
    }

    // Verify it is in Pending state
    if (visitor.status !== 'Pending') {
      return res.status(400).json({ message: `Cannot update status. Current status is: ${visitor.status}` });
    }

    // Remarks is mandatory for rejection
    if (status === 'Rejected' && (!remarks || remarks.trim() === '')) {
      return res.status(400).json({ message: 'Remarks are required when rejecting a visitor request' });
    }

    visitor.status = status;
    visitor.remarks = remarks || '';
    await visitor.save();

    // Record Activity
    const activity = new Activity({
      visitorId: visitor._id,
      action: status,
      performedBy: req.user._id
    });
    await activity.save();

    res.json({
      message: `Visitor request ${status.toLowerCase()} successfully`,
      visitor
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error updating visitor status', error: error.message });
  }
});

// @route   PUT /api/visitors/:id/checkin
// @desc    Check In visitor (Receptionist only)
// @access  Private (Receptionist only)
router.put('/:id/checkin', protect, authorize('receptionist'), validateCheckInRules, async (req, res) => {
  try {
    const visitor = req.visitorRecord;
    
    visitor.status = 'CheckedIn';
    visitor.checkInTime = new Date();
    await visitor.save();

    // Record Activity
    const activity = new Activity({
      visitorId: visitor._id,
      action: 'CheckedIn',
      performedBy: req.user._id
    });
    await activity.save();

    res.json({
      message: 'Visitor checked in successfully',
      visitor
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error during check-in', error: error.message });
  }
});

// @route   PUT /api/visitors/:id/checkout
// @desc    Check Out visitor (Receptionist only)
// @access  Private (Receptionist only)
router.put('/:id/checkout', protect, authorize('receptionist'), validateCheckOutRules, async (req, res) => {
  try {
    const visitor = req.visitorRecord;
    
    visitor.status = 'CheckedOut';
    visitor.checkOutTime = new Date();
    await visitor.save();

    // Record Activity
    const activity = new Activity({
      visitorId: visitor._id,
      action: 'CheckedOut',
      performedBy: req.user._id
    });
    await activity.save();

    res.json({
      message: 'Visitor checked out successfully',
      visitor
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error during check-out', error: error.message });
  }
});

// @route   PUT /api/visitors/:id/cancel
// @desc    Cancel visitor request (Receptionist/Admin)
// @access  Private
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) {
      return res.status(404).json({ message: 'Visitor record not found' });
    }

    // Only allow cancel if status is Pending or Approved (cannot cancel checked-in/out)
    if (!['Pending', 'Approved'].includes(visitor.status)) {
      return res.status(400).json({ message: `Cannot cancel a visit that is already ${visitor.status.toLowerCase()}` });
    }

    // Role check: Admin, Receptionist, or the host Employee can cancel
    const isAllowed = 
      req.user.role === 'admin' || 
      req.user.role === 'receptionist' || 
      visitor.employeeToVisit.toString() === req.user._id.toString();

    if (!isAllowed) {
      return res.status(403).json({ message: 'Not authorized to cancel this visitor request' });
    }

    visitor.status = 'Cancelled';
    await visitor.save();

    // Record Activity
    const activity = new Activity({
      visitorId: visitor._id,
      action: 'Cancelled',
      performedBy: req.user._id
    });
    await activity.save();

    res.json({
      message: 'Visitor request cancelled successfully',
      visitor
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error cancelling visit', error: error.message });
  }
});

// @route   GET /api/visitors/:id/activity
// @desc    Get activity logs for a specific visitor
// @access  Private
router.get('/:id/activity', protect, async (req, res) => {
  try {
    const activities = await Activity.find({ visitorId: req.params.id })
      .populate('performedBy', 'name role')
      .sort({ timestamp: 1 });
    
    res.json(activities);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching activity history', error: error.message });
  }
});

module.exports = router;
