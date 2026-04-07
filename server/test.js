import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import userModel from './models/userModel.js';

connectDB().then(async () => {
   const user = await userModel.findById('69d28dfa65084eba2e14dd20');
   if(user) {
      const address = user.addresses[0];
      const row = typeof address?.toObject === "function" ? address.toObject() : { ...(address || {}) };
      console.log(JSON.stringify(row, null, 2));
   }
   process.exit(0);
});
