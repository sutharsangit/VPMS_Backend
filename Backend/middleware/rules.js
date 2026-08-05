const Visitor = require('../models/Visitor');
const User = require('../models/User');

const validateRegistrationRules = async (req, res, next) => {
  try {
    const { email, phone, date, expectedArrivalTime, employeeToVisit } = req.body;

    if (!email || !phone || !date || !expectedArrivalTime || !employeeToVisit) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Check if employee exists and is actually an employee
    const employee = await User.findById(employeeToVisit);
    if (!employee || employee.role !== 'employee') {
      return res.status(400).json({ message: 'Invalid host employee selected' });
    }

    // Normalizing check date to midnight (YYYY-MM-DD)
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Rule 3: Visit date cannot be earlier than the current date.
    if (checkDate < today) {
      return res.status(400).json({ message: 'Rule 3 Violation: Visit date cannot be earlier than today.' });
    }

    // Rule 4: For today's registrations, expected arrival time cannot be earlier than the current time.
    if (checkDate.getTime() === today.getTime()) {
      const [expectedHour, expectedMinute] = expectedArrivalTime.split(':').map(Number);
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();

      if (expectedHour < currentHour || (expectedHour === currentHour && expectedMinute < currentMinute)) {
        return res.status(400).json({ 
          message: `Rule 4 Violation: Expected arrival time (${expectedArrivalTime}) cannot be earlier than the current time (${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}).` 
        });
      }
    }

    // Rule 1: A visitor cannot have more than one active visit at the same time.
    // Active visit means status is Pending, Approved, or CheckedIn.
    const activeVisit = await Visitor.findOne({
      $or: [{ email }, { phone }],
      status: { $in: ['Pending', 'Approved', 'CheckedIn'] }
    });
    if (activeVisit) {
      return res.status(400).json({ 
        message: `Rule 1 Violation: Visitor has an active visit request in progress (Status: ${activeVisit.status}).` 
      });
    }

    // Rule 2: Duplicate visitor registrations for the same visitor on the same date should not be allowed.
    const startOfDay = new Date(checkDate);
    const endOfDay = new Date(checkDate);
    endOfDay.setHours(23, 59, 59, 999);

    const duplicateVisit = await Visitor.findOne({
      $or: [{ email }, { phone }],
      date: { $gte: startOfDay, $lte: endOfDay },
      status: { $ne: 'Cancelled' }
    });
    if (duplicateVisit) {
      return res.status(400).json({ 
        message: 'Rule 2 Violation: Duplicate visitor registration for this visitor on the same date is not allowed.' 
      });
    }

    // Rule 5: An employee cannot have more than three pending visitor requests awaiting approval.
    const pendingCount = await Visitor.countDocuments({
      employeeToVisit,
      status: 'Pending'
    });
    if (pendingCount >= 3) {
      return res.status(400).json({ 
        message: `Rule 5 Violation: The selected employee (${employee.name}) cannot have more than 3 pending visitor requests awaiting approval (Currently has ${pendingCount}).` 
      });
    }

    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error in registration rules validation', error: error.message });
  }
};

const validateCheckInRules = async (req, res, next) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) {
      return res.status(404).json({ message: 'Visitor record not found' });
    }

    // Rule 6: Visitors can only be checked in after approval.
    // Rule 9: Rejected visitor requests cannot be checked in.
    if (visitor.status === 'Pending') {
      return res.status(400).json({ message: 'Rule 6 Violation: Visitors can only be checked in after employee approval.' });
    }
    if (visitor.status === 'Rejected') {
      return res.status(400).json({ message: 'Rule 9 Violation: Rejected visitor requests cannot be checked in.' });
    }
    if (visitor.status === 'Cancelled') {
      return res.status(400).json({ message: 'Rule Violation: Cancelled visitor requests cannot be checked in.' });
    }
    if (visitor.status === 'CheckedOut') {
      return res.status(400).json({ message: 'Rule Violation: Visitor has already checked out.' });
    }

    // Rule 7: A visitor who is already checked in cannot be checked in again until checked out.
    if (visitor.status === 'CheckedIn') {
      return res.status(400).json({ message: 'Rule 7 Violation: A visitor who is already checked in cannot be checked in again.' });
    }

    req.visitorRecord = visitor; // Pass to controller
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error in check-in rules validation', error: error.message });
  }
};

const validateCheckOutRules = async (req, res, next) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) {
      return res.status(404).json({ message: 'Visitor record not found' });
    }

    if (visitor.status !== 'CheckedIn') {
      return res.status(400).json({ message: 'Visitor must be Checked In to perform Check Out.' });
    }

    // Rule 8: Check-out time must always be later than check-in time.
    const now = new Date();
    if (now <= new Date(visitor.checkInTime)) {
      return res.status(400).json({ message: 'Rule 8 Violation: Check-out time must always be later than check-in time.' });
    }

    req.visitorRecord = visitor; // Pass to controller
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error in check-out rules validation', error: error.message });
  }
};

module.exports = {
  validateRegistrationRules,
  validateCheckInRules,
  validateCheckOutRules
};
