const dns = require('dns');
const mongoose = require('mongoose');

// Prefer IPv4 on Windows/campus networks where IPv6 SRV lookups may stall
if (typeof dns.setDefaultResultOrder === 'function') {
  dns.setDefaultResultOrder('ipv4first');
}

const connectWithOptions = (uri) =>
  mongoose.connect(uri, {
    autoIndex: process.env.NODE_ENV !== 'production',
    serverSelectionTimeoutMS: 10000,
    family: 4,
  });

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  mongoose.set('strictQuery', true);

  let conn;
  try {
    conn = await connectWithOptions(uri);
  } catch (err) {
    const isSrvDnsRefused =
      uri.startsWith('mongodb+srv://') &&
      (err.code === 'ECONNREFUSED' ||
        err.code === 'EREFUSED' ||
        err.code === 'ETIMEOUT' ||
        /querySrv/i.test(err.message));

    if (!isSrvDnsRefused) throw err;

    console.warn(`[MongoDB] SRV lookup failed (${err.code || 'DNS'}). Retrying with public DNS (8.8.8.8, 1.1.1.1)...`);
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    conn = await connectWithOptions(uri);
  }

  console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;
