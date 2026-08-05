const express = require('express');
const router = express.Router();
const Visitor = require('../models/Visitor');
const User = require('../models/User');
const Activity = require('../models/Activity');
const { protect, authorize } = require('../middleware/auth');

// @route   GET /api/reports/dashboard
// @desc    Get dashboard metrics (role-specific where applicable)
// @access  Private
router.get('/dashboard', protect, async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // Queries based on roles
    let pendingQuery = { status: 'Pending' };
    let todayQuery = { date: { $gte: todayStart, $lte: todayEnd }, status: { $ne: 'Cancelled' } };
    let insideQuery = { status: 'CheckedIn' };
    let scheduledQuery = { status: 'Approved', date: { $gte: todayStart } };

    if (req.user.role === 'employee') {
      pendingQuery.employeeToVisit = req.user._id;
      todayQuery.employeeToVisit = req.user._id;
      insideQuery.employeeToVisit = req.user._id;
      scheduledQuery.employeeToVisit = req.user._id;
    }

    // Run parallel counts
    const [
      pendingRequests,
      todayVisitors,
      currentlyInside,
      scheduledVisitors,
      totalEmployees
    ] = await Promise.all([
      Visitor.countDocuments(pendingQuery),
      Visitor.countDocuments(todayQuery),
      Visitor.countDocuments(insideQuery),
      Visitor.countDocuments(scheduledQuery),
      User.countDocuments({ role: 'employee' })
    ]);

    res.json({
      pendingRequests,
      todayVisitors,
      currentlyInside,
      scheduledVisitors,
      totalEmployees
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching dashboard metrics', error: error.message });
  }
});

// @route   GET /api/reports/statistics
// @desc    Get summary statistics based on filters (Today, This Week, Custom Date Range)
// @access  Private (Admin only)
router.get('/statistics', protect, authorize('admin'), async (req, res) => {
  try {
    const { range, startDate, endDate } = req.query;

    let start = new Date();
    let end = new Date();
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);

    if (range === 'Today') {
      // already set to today
    } else if (range === 'ThisWeek') {
      const currentDay = start.getDay(); // 0 is Sunday
      const diff = start.getDate() - currentDay + (currentDay === 0 ? -6 : 1); // adjust start to Monday
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
      
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);
    } else if (range === 'Custom' && startDate && endDate) {
      start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
    }

    const visitors = await Visitor.find({
      date: { $gte: start, $lte: end }
    }).populate('employeeToVisit', 'name department');

    const total = visitors.length;
    const pending = visitors.filter(v => v.status === 'Pending').length;
    const approved = visitors.filter(v => v.status === 'Approved').length;
    const rejected = visitors.filter(v => v.status === 'Rejected').length;
    const checkedIn = visitors.filter(v => v.status === 'CheckedIn').length;
    const checkedOut = visitors.filter(v => v.status === 'CheckedOut').length;
    const cancelled = visitors.filter(v => v.status === 'Cancelled').length;

    // Visitors by department
    const deptStats = {};
    visitors.forEach(v => {
      if (v.employeeToVisit && v.employeeToVisit.department) {
        const dept = v.employeeToVisit.department;
        deptStats[dept] = (deptStats[dept] || 0) + 1;
      }
    });

    res.json({
      summary: {
        total,
        pending,
        approved,
        rejected,
        checkedIn,
        checkedOut,
        cancelled
      },
      deptStats,
      visitors
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error generating reports', error: error.message });
  }
});

// @route   GET /api/reports/activity-history
// @desc    Get all recent activities (Admin only)
// @access  Private (Admin only)
router.get('/activity-history', protect, authorize('admin'), async (req, res) => {
  try {
    const activities = await Activity.find()
      .populate({
        path: 'visitorId',
        select: 'name email phone'
      })
      .populate('performedBy', 'name role')
      .sort({ timestamp: -1 })
      .limit(100);

    res.json(activities);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching activity history', error: error.message });
  }
});

module.exports = router;
