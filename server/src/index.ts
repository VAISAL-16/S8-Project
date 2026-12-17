import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/db.js';

const port = Number(process.env.PORT ?? 5000);
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error('MONGODB_URI is required. Add it to server/.env before starting the API.');
}

await connectDatabase(mongoUri);

app.listen(port, () => {
  console.log(`Healthcare accessibility API listening on http://localhost:${port}`);
});