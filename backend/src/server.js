require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  const server = app.listen(PORT, () => {
    console.log(`Backend đang chạy tại http://localhost:${PORT}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Cổng ${PORT} đang được sử dụng. Hãy tắt tiến trình cũ hoặc đổi PORT trong backend/.env.`);
      process.exit(1);
    }
    throw error;
  });
});
