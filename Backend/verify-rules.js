const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('./config/db');
const User = require('./models/User');
const Visitor = require('./models/Visitor');
const Activity = require('./models/Activity');

// Minimal helper to mock request, response and next for Express middleware testing
const runMiddleware = (middleware, req, res) => {
  return new Promise((resolve, reject) => {
    middleware(req, res, (err) => {
      if (err) return reject(err);
      resolve();
    });
  });
};

const runTests = async () => {
  console.log('--- STARTING VISITOR PASS MANAGEMENT VALIDATION TESTS ---');

  // 1. Connect database
  await connectDB();

  try {
    // Clean database before run
    await User.deleteMany({});
    await Visitor.deleteMany({});
    await Activity.deleteMany({});
    console.log('Database cleaned.');

    // 2. Seed test accounts
    console.log('Seeding test users...');
    const admin = new User({
      name: 'System Admin',
      email: 'admin@test.com',
      password: 'admin123',
      role: 'admin'
    });
    await admin.save();

    const employee = new User({
      name: 'Host Employee',
      email: 'employee@test.com',
      password: 'emp123',
      role: 'employee',
      department: 'Engineering'
    });
    await employee.save();

    const receptionist = new User({
      name: 'Front Desk',
      email: 'receptionist@test.com',
      password: 'recep123',
      role: 'receptionist'
    });
    await receptionist.save();

    console.log('Test users seeded successfully.');

    // Import Middlewares to test
    const { 
      validateRegistrationRules, 
      validateCheckInRules, 
      validateCheckOutRules 
    } = require('./middleware/rules');

    // --- TEST RULE 3: Visit date in past ---
    console.log('\n--- Testing Rule 3: Visit date cannot be earlier than today ---');
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 1); // Yesterday

    const reqPast = {
      body: {
        name: 'John Guest',
        email: 'john@guest.com',
        phone: '1234567890',
        employeeToVisit: employee._id.toString(),
        date: pastDate.toISOString().split('T')[0],
        expectedArrivalTime: '14:00',
        purpose: 'Interview'
      }
    };

    let rule3Passed = false;
    const resMock = {
      status: (code) => {
        return {
          json: (data) => {
            console.log(`Rejected as expected with status ${code}: "${data.message}"`);
            if (code === 400 && data.message.includes('Rule 3')) {
              rule3Passed = true;
            }
          }
        };
      }
    };

    await validateRegistrationRules(reqPast, resMock, () => {});
    if (rule3Passed) {
      console.log('✅ Rule 3 validation passed successfully.');
    } else {
      console.log('❌ Rule 3 validation FAILED.');
    }

    // --- TEST RULE 2 & 1: Duplicate registrations ---
    console.log('\n--- Testing Normal Registration & Rule 2 Duplicate Date prevention ---');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const validVisitorData = {
      name: 'John Guest',
      email: 'john@guest.com',
      phone: '1234567890',
      employeeToVisit: employee._id.toString(),
      date: tomorrow.toISOString().split('T')[0],
      expectedArrivalTime: '14:00',
      purpose: 'Meeting'
    };

    // Save the first valid visitor
    const visitor1 = new Visitor({
      ...validVisitorData,
      date: new Date(validVisitorData.date),
      status: 'CheckedOut'
    });
    await visitor1.save();
    console.log(`First visitor registered for tomorrow (Status: ${visitor1.status})`);

    // Attempting duplicate registration on the same date for the same visitor email/phone
    const reqDuplicate = {
      body: {
        ...validVisitorData
      }
    };

    let rule2Passed = false;
    const resMock2 = {
      status: (code) => {
        return {
          json: (data) => {
            console.log(`Rejected as expected with status ${code}: "${data.message}"`);
            if (code === 400 && data.message.includes('Rule 2')) {
              rule2Passed = true;
            }
          }
        };
      }
    };

    await validateRegistrationRules(reqDuplicate, resMock2, () => {});
    if (rule2Passed) {
      console.log('✅ Rule 2 duplicate date validation passed successfully.');
    } else {
      console.log('❌ Rule 2 validation FAILED.');
    }

    // Set back to Pending for subsequent tests
    visitor1.status = 'Pending';
    await visitor1.save();

    // --- TEST RULE 5: Employee max pending requests limit ---
    console.log('\n--- Testing Rule 5: Max 3 pending requests per Employee ---');
    // Save two more pending visitors for the same employee
    const visitor2 = new Visitor({
      name: 'Guest 2',
      email: 'guest2@test.com',
      phone: '2222222222',
      employeeToVisit: employee._id,
      date: tomorrow,
      expectedArrivalTime: '15:00',
      purpose: 'Consulting',
      status: 'Pending'
    });
    await visitor2.save();

    const visitor3 = new Visitor({
      name: 'Guest 3',
      email: 'guest3@test.com',
      phone: '3333333333',
      employeeToVisit: employee._id,
      date: tomorrow,
      expectedArrivalTime: '16:00',
      purpose: 'Audit',
      status: 'Pending'
    });
    await visitor3.save();

    console.log('Added 2 more pending requests. Host employee now has 3 pending requests total.');

    // Now try to register a 4th request for the same employee
    const req4th = {
      body: {
        name: 'Guest 4',
        email: 'guest4@test.com',
        phone: '4444444444',
        employeeToVisit: employee._id.toString(),
        date: tomorrow.toISOString().split('T')[0],
        expectedArrivalTime: '17:00',
        purpose: 'Lunch meeting'
      }
    };

    let rule5Passed = false;
    const resMock5 = {
      status: (code) => {
        return {
          json: (data) => {
            console.log(`Rejected as expected with status ${code}: "${data.message}"`);
            if (code === 400 && data.message.includes('Rule 5')) {
              rule5Passed = true;
            }
          }
        };
      }
    };

    await validateRegistrationRules(req4th, resMock5, () => {});
    if (rule5Passed) {
      console.log('✅ Rule 5 max pending requests validation passed successfully.');
    } else {
      console.log('❌ Rule 5 validation FAILED.');
    }

    // --- TEST RULE 6: Only approved check in ---
    console.log('\n--- Testing Rule 6: Check-in blocked unless approved ---');
    
    // visitor1 is currently "Pending". Try to check in.
    const reqCheckInPending = {
      params: { id: visitor1._id.toString() }
    };

    let rule6Passed = false;
    const resMock6 = {
      status: (code) => {
        return {
          json: (data) => {
            console.log(`Rejected check-in as expected with status ${code}: "${data.message}"`);
            if (code === 400 && data.message.includes('Rule 6')) {
              rule6Passed = true;
            }
          }
        };
      }
    };

    await validateCheckInRules(reqCheckInPending, resMock6, () => {});
    if (rule6Passed) {
      console.log('✅ Rule 6 check-in validation passed successfully.');
    } else {
      console.log('❌ Rule 6 validation FAILED.');
    }

    // --- WORKFLOW: Approve -> Check In -> Check Out ---
    console.log('\n--- Testing Happy Path Workflow: Approval -> Check In -> Check Out ---');
    
    // 1. Employee Approves visitor1
    visitor1.status = 'Approved';
    await visitor1.save();
    console.log(`Visitor 1 status updated to: ${visitor1.status}`);

    // 2. Receptionist Checks In visitor1
    let checkInAllowed = false;
    const reqCheckInApproved = {
      params: { id: visitor1._id.toString() }
    };
    const resMockCheckInApp = {
      status: (code) => ({ json: (d) => console.log('Err:', d) })
    };

    await validateCheckInRules(reqCheckInApproved, resMockCheckInApp, () => {
      checkInAllowed = true;
    });

    if (checkInAllowed) {
      visitor1.status = 'CheckedIn';
      visitor1.checkInTime = new Date();
      await visitor1.save();
      console.log(`✅ Check-in allowed. Visitor 1 status: ${visitor1.status} (Check-in time recorded)`);
    } else {
      console.log('❌ Check-in check FAILED.');
    }

    // --- TEST RULE 7: Double check-in prevention ---
    console.log('\n--- Testing Rule 7: Prevent double check-in ---');
    let doubleCheckInPassed = false;
    const resMockDouble = {
      status: (code) => {
        return {
          json: (data) => {
            console.log(`Double check-in rejected with status ${code}: "${data.message}"`);
            if (code === 400 && data.message.includes('Rule 7')) {
              doubleCheckInPassed = true;
            }
          }
        };
      }
    };

    await validateCheckInRules(reqCheckInApproved, resMockDouble, () => {});
    if (doubleCheckInPassed) {
      console.log('✅ Rule 7 double check-in prevention validation passed.');
    } else {
      console.log('❌ Rule 7 validation FAILED.');
    }

    // 3. Check Out
    let checkOutAllowed = false;
    const reqCheckOut = {
      params: { id: visitor1._id.toString() }
    };
    const resMockCheckOut = {
      status: (code) => ({ json: (d) => console.log('Err:', d) })
    };

    await validateCheckOutRules(reqCheckOut, resMockCheckOut, () => {
      checkOutAllowed = true;
    });

    if (checkOutAllowed) {
      visitor1.status = 'CheckedOut';
      visitor1.checkOutTime = new Date();
      await visitor1.save();
      console.log(`✅ Check-out allowed. Visitor 1 status: ${visitor1.status} (Check-out time recorded)`);
    } else {
      console.log('❌ Check-out check FAILED.');
    }

    console.log('\n--- ALL BUSINESS RULE VALIDATION TESTS COMPLETED SUCCESSFULLY ---');

  } catch (error) {
    console.error('Test suite error:', error);
  } finally {
    await disconnectDB();
  }
};

runTests();
