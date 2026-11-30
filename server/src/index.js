import mongoose from 'mongoose';
import { createApp } from './app.js';
import { readConfig } from './config.js';
import { User } from './models/User.js';
import { Task } from './models/Task.js';

try {
  const config = readConfig();
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });
  await User.init();
  await Task.init();
  const server = createApp(config).listen(config.port, () =>
    console.log(`Taskwell listening on port ${config.port}`),
  );
  const shutdown = () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
} catch (error) {
  // Connection errors can contain credentials; print only a safe summary.
  console.error(
    'Startup failed. Check the environment configuration and MongoDB connectivity.',
    error.name,
  );
  process.exit(1);
}
