// The database connection. Mongoose is told to refuse the two classic NoSQL tricks itself,
// as a second wall behind the request checks in app.js.
import mongoose from 'mongoose';

// Filters that name fields the schema does not have are dropped, not passed to MongoDB.
mongoose.set('strictQuery', true);
// An object such as { $ne: null } inside a filter is compared as a value, never run as an operator.
// Our own operators must say they are meant: { stock: mongoose.trusted({ $gte: qty }) }.
// Forgetting it fails safely (the query is refused), it never opens a hole.
mongoose.set('sanitizeFilter', true);

export async function connectDb(uri) {
  // Always the kadam database: the production user may read and write only that one.
  await mongoose.connect(uri, { dbName: 'kadam', serverSelectionTimeoutMS: 10_000, maxPoolSize: 10 });
  return mongoose.connection;
}

export const dbReady = () => mongoose.connection.readyState === 1;

export const closeDb = () => mongoose.disconnect();
