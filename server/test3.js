import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import userModel from './models/userModel.js';
import { getUserProfile } from './controllers/userController.js';

connectDB().then(async () => {
    const req = { body: { userId: '69d28dfa65084eba2e14dd20' } };
    const res = {
        json: (data) => {
            console.log(JSON.stringify(data.user.addresses, null, 2));
            process.exit(0);
        },
        status: () => res
    };
    await getUserProfile(req, res);
});
