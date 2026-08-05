const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { connectDB } = require('./config/db');
const User = require('./models/User');

// Load environment variables
dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Routes Mounts
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/visitors', require('./routes/visitors'));
app.use('/api/reports', require('./routes/reports'));

// Test Route
app.get('/', (req, res) => {
  res.send('Visitor Pass Management API is running...');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal Server Error', error: err.message });
});

const PORT = process.env.PORT || 5000;

// Seed Admin & Users if DB is empty
const seedDatabase = async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('Database empty. Seeding default accounts...');

      const seedUsers = [
        {
          name: 'System Admin',
          email: 'admin@visitorpass.com',
          password: 'admin123',
          role: 'admin',
          contact: '+1111111111',
          department: 'Administration'
        },
        {
          name: 'Front Receptionist',
          email: 'receptionist@visitorpass.com',
          password: 'recep123',
          role: 'receptionist',
          contact: '+2222222222',
          department: 'Reception'
        },
        {
          name: 'John Doe (Engineering)',
          email: 'employee@visitorpass.com',
          password: 'emp123',
          role: 'employee',
          contact: '+3333333333',
          department: 'Engineering'
        },
        {
          name: 'Sarah Jenkins (Human Resources)',
          email: 'employee2@visitorpass.com',
          password: 'emp123',
          role: 'employee',
          contact: '+4444444444',
          department: 'HR'
        }
      ];

      // Save each user to trigger pre-save password hashing hook
      for (const userData of seedUsers) {
        const user = new User(userData);
        await user.save();
      }

      console.log('Database seeded successfully.');
      console.log('Seeded Users:');
      console.log(' - Admin: admin@visitorpass.com / admin123');
      console.log(' - Receptionist: receptionist@visitorpass.com / recep123');
      console.log(' - Employee 1: employee@visitorpass.com / emp123');
      console.log(' - Employee 2: employee2@visitorpass.com / emp123');
    }
  } catch (error) {
    console.error('Error seeding database:', error.message);
  }
};

// Connect to Database & Start Server
const startServer = async () => {
  await connectDB();
  await seedDatabase();
  
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
