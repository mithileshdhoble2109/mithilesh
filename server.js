require('dotenv').config();
const app = require('./src/app');
const { ensureInitialized, getDbMode } = require('./src/db/client');

const PORT = Number(process.env.PORT || 3000);

(async () => {
  try {
    await ensureInitialized();
    app.listen(PORT, () => {
      console.log(`DriveEase running at http://localhost:${PORT}`);
      console.log(`Database mode: ${getDbMode()}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
})();
