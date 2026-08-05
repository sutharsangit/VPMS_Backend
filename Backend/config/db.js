const mongoose = require('mongoose');

let mongoServer;

const connectDB = async () => {
  try {
    let dbUri = process.env.MONGODB_URI;

    if (!dbUri) {
      // Render sets process.env.RENDER to "true" automatically.
      if (process.env.NODE_ENV === 'production' || process.env.RENDER === 'true') {
        console.error('========================================================================');
        console.error('🔥 ERROR: MONGODB_URI is missing in the production environment!');
        console.error('Please configure your MongoDB Atlas connection string in Render Dashboard.');
        console.error('========================================================================');
        throw new Error('MONGODB_URI environment variable is required in production.');
      }

      console.log('No MONGODB_URI found in environment. Attempting to load in-memory MongoDB...');
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        mongoServer = await MongoMemoryServer.create();
        dbUri = mongoServer.getUri();
        console.log(`In-memory MongoDB server started at: ${dbUri}`);
      } catch (err) {
        console.warn('In-memory MongoDB server is unavailable (possibly devDependencies are omitted).');
        console.log('Attempting connection to local default: mongodb://127.0.0.1:27017/visitor_pass');
        dbUri = 'mongodb://127.0.0.1:27017/visitor_pass';
      }
    }

    const conn = await mongoose.connect(dbUri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error connecting to database: ${error.message}`);
    process.exit(1);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
    console.log('MongoDB Disconnected');
  } catch (error) {
    console.error(`Error disconnecting database: ${error.message}`);
  }
};

module.exports = { connectDB, disconnectDB };
