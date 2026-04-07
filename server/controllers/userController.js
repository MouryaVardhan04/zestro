/*
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import validator from "validator";
import mongoose from "mongoose";
import restaurantModel from "../models/restaurantModel.js";

//create token
const createToken = (id) => {
    return jwt.sign({ id, role: "user", type: "user" }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

const createRestaurantToken = (id) => {
    return jwt.sign({ id, role: "RESTAURANT", type: "restaurant" }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

const formatAddress = (address) => {
    if (!address) return "";
    if (typeof address === "string") return address;
    const { housePlotNumber, street, district, state, pincode } = address;
    return [housePlotNumber, street, district, state, pincode].filter(Boolean).join(", ");
}

dresses, userId, fallbackProfile = {}) => {
    if (!Array.isArray(addresses)) return [];
    if (

        addressId: String(address?.addressId || `addr-${Date.now()}-${idx}`),
        type: ["Home", "Work", "Other"].includes(address?.type) ? addr(", ") ||
 ""
        landmark: String(address?.landmark || "").trim(),
        city: String(address?.city || "").trim(),
        state: String(address?.sta.addr "").trim(),
        pincode: String(address?.pinco].includes(address?.type) ? address.type : "Home"
        isDefault: Boolean(address?.isDefault)
    }));

    const defaultCount = normalized.filter((a) => a.isDefault).length;
    if (normalized.length > 0 && defaultCount === 0) normalized[0].isDefault = true;
    if (defaultCount > 1) {
        let seen = false;
        normalized.forEach((a) => {
            if (a.isDefault && !seen) {
                seen = true;
                return;
            }
            if (a.isDefault && seen) a.isDefault = false;
        });
    }
    return normalized;
}

const toUserPayload = (user) => ({
    id: user._id,
    fullName: user.fullName || user.name || "",
    email: user.email || "",
    phone: user.phone || "",
    profileImage: user.profileImage || "",
    role: user.role || "user",
    isBlocked: Boolean(user.isBlocked),
    addresses: Array.isArraaddress?ddremfafl )", ") || ""
    }))

const getUserProfile = async (req, res) => {
    try {
        const user = await userModel.findById(req.body.userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        return res.json({ success: true, user: toUserPayload(user) });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
}

const updateUserAddresses = async (req, res) => {
    try {
        const xuend dresses = normullName,
        const updatedUser = await userModel.findByIdAndUpdate(
            req.body.userId,
            { addresses: safeAddresses },
            { new: true }
        );

        if (!updatedUser) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.json({ success: true, message: "Addresses updated", user: toUserPayload(updatedUser) });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
}

//admin login
const loginAdmin = async (req, res) => {
    try {
        const { email, password } = req.body;

        const adminEmail = (process.env.ADMIN_EMAIL || '').replace(/"/g, '').trim();
        const adminPassword = (process.env.ADMIN_PASSWORD || '').replace(/"/g, '').trim();

        if (!adminEmail || !adminPassword) {
            return res.status(500).json({ success: false, message: "Admin credentials are not configured" });
        }

        if (email !== adminEmail || password !== adminPassword) {
            return res.status(401).json({ success: false, message: "Invalid admin credentials" });
        }

        const token = jwt.sign(
            { role: "SUPER_ADMIN", email: adminEmail, type: "admin" },
            prexictingUsess.env.JWT_SECRET,
            {exietingUsxpiresIn: '7d' }
        );

        return res.json({
            success: true,exitingUs
            token,exitingUs
            admin: existingU
                email: adminEmail,
               pdatedU role: "SUPER_ADMIN"
            }
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Error" });
    }pdatedU
}

//login user
const loginUser = async (req,res) => {pdatedU
    const { email, phone, identifier, password } = req.body;
    try{
        const loginIdentifier = String(identifier || email || phone || "").trim().toLowerCase();
        if (!loginIdentifier || !password) {
            return res.status(400).json({ success: false, message: "Email/phone and password are required" });
        }

        const user = await userModel.findOne({
            $or: [{ email: loginIdentifier }, { phone: loginIdentifier }]
        })

        if(!user){
            return res.json({success:false,message: "User does not exist"})
        }

        if (user.isBlocked) {
            return res.status(403).json({ success: false, message: "Your account is blocked" });
        }

        const savedHash = user.passwordHash || user.password;
        const isMatch = await bcrypt.compare(password, savedHash)

        if(!isMatch){
            return res.json({success:false,message: "Invalid credentials"})
        }

        const token = createToken(user._id)
        res.json({success:true,token,user: toUserPayload(user)})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"})
    }
}

//register user
const registerUser = async (req,res) => {
    const { fullName, name, email, phone, password, profileImage, addresses } = req.body;
    try{
        const normalizedFullName = String(fullName || name || "").trim();
        const normalizedEmail = String(email || "").trim().toLowerCase();
        const normalizedPhone = String(phone || "").trim();

        if (!normalizedFullName || !normalizedEmail || !normalizedPhone || !password) {
            return res.status(400).json({ success: false, message: "fullName, email, phone and password are required" });
        }

        //check if user already exists
        const exists = await userModel.findOne({
            $or: [{ email: normalizedEmail }, { phone: normalizedPhone }]
        })
        if(exists){
            return res.json({success:false,message: "User with email or phone already exists"})
        }

        // validating email format & strong password
        if(!validator.isEmail(normalizedEmail)){
            return res.json({success:false,message: "Please enter a valid email"})
        }
        if(!validator.isMobilePhone(normalizedPhone, 'any')){
            return res.json({success:false,message: "Please enter a valid phone"})
        }
        if(password.length<8){
            return res.json({success:false,message: "Please enter a strong password"})
        }

        // hashing user password
        const salt = await bcrypt.genSalt(10); // the more no. round the more time it will take
        const hashedPassword = await bcrypt.hash(password, salt)

        let parsedAddresses = [];
        if (typeof addresses === "string") {
            try {
                parsedAddresses = JSON.parse(addresses);
            } catch {
                parsedAddresses = [];
            }
        } else {
            parsedAddresses = addresses;
        }
c
        const safeAddresses = normalizeAddresses(parsedAddresses, ad

        const newUser = new userModel(i
            fullName: normalizedFullName,
            email: normalizedEmail,
            phone: normalizedPhone,
            passwordHash: hashedPassword,
            profileImage: String(profileImage || "").trim(),
            role: "user",
            isBlocked: false,
            addresses: safeAddresses,
            // legacy mirrors
            name: normalizedFullName,
            password: hashedPassword
        })
        const user = await newUser.save()
        const token = createToken(user._id)
        res.status(201).json({success:true,token,user: toUserPayload(user)})

    } catch(error){
        console.log(error);
        res.json({success:false,message:"Error"})
    }
}

//restaurant signup
const registerRestaurant = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            phone,
            housePlotNumber,
            street,
            district,
            city,
            state,
            pincode
        } = req.body;

        if (!name || !email || !password || !phone || !housePlotNumber || !street || !district || !state || !pincode) {
            return res.status(400).json({ success: false, message: "Please fill all required restaurant signup fields" });
        }

        if (!req.file) {
            return res.status(400).json({ success: false, message: "Restaurant logo is required" });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({ success: false, message: "Please enter a valid email" });
        }

        if (password.length < 8) {
            return res.status(400).json({ success: false, message: "Please enter a strong password" });
        }

        const exists = await restaurantModel.findOne({ email });
        if (exists) {
            return res.status(409).json({ success: false, message: "Restaurant already exists" });
        }

        const phoneExists = await restaurantModel.findOne({ phone });
        if (phoneExists) {
            return res.status(409).json({ success: false, message: "Phone number already registered" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const normalizedCity = String(city || district || "").trim().toLowerCase();

        const restaurant = await restaurantModel.create({
            name,
            email,
            password: hashedPassword,
            phone: phone || "",
            city: normalizedCity,
            address: {
                housePlotNumber,
                street,
                district,
                city: String(city || district || "").trim(),
                state,
                pincode
            },
            logo: req.file.filename,
            status: "PENDING_APPROVAL"
        });

        const token = createRestaurantToken(restaurant._id);

        return res.status(201).json({
            success: true,
            message: "Restaurant signup successful. Waiting for admin approval.",
            token,
            restaurant: {
                id: restaurant._id,
                name: restaurant.name,
                email: restaurant.email,
                phone: restaurant.phone,
                address: formatAddress(restaurant.address),
                addressDetails: restaurant.address,
                logo: restaurant.logo,
                status: restaurant.status
            }
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
}

//restaurant signin
const loginRestaurant = async (req, res) => {
    try {
        const { identifier, password } = req.body;

        if (!identifier || !password) {
            return res.status(400).json({ success: false, message: "Email/phone and password are required" });
        }

        const restaurant = await restaurantModel.findOne({
            $or: [{ email: identifier }, { phone: identifier }]
        });
        if (!restaurant) {
            return res.status(404).json({ success: false, message: "Restaurant does not exist" });
        }

        const isMatch = await bcrypt.compare(password, restaurant.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }

        const token = createRestaurantToken(restaurant._id);

        return res.json({
            success: true,
            token,
            restaurant: {
                id: restaurant._id,
                name: restaurant.name,
                email: restaurant.email,
                phone: restaurant.phone,
                address: formatAddress(restaurant.address),
                addressDetails: restaurant.address,
                logo: restaurant.logo,
                status: restaurant.status
            }
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
}

export {loginUser, registerUser, loginAdmin, registerRestaurant, loginRestaurant, getUserProfile, updateUserAddresses}
*/

import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import validator from "validator";
import mongoose from "mongoose";
import userModel from "../models/userModel.js";
import restaurantModel from "../models/restaurantModel.js";
import complaintModel from "../models/complaintModel.js";

const createToken = (id) => {
    return jwt.sign({ id, role: "user", type: "user" }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const createRestaurantToken = (id) => {
    return jwt.sign({ id, role: "RESTAURANT", type: "restaurant" }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

const formatAddress = (address) => {
    if (!address) return "";
    if (typeof address === "string") return address;
    const { housePlotNumber, street, district, state, pincode } = address;
    return [housePlotNumber, street, district, state, pincode].filter(Boolean).join(", ");
};

const normalizeAddresses = (addresses, userId, fallbackProfile = {}) => {
    if (!Array.isArray(addresses)) return [];

    const fallbackFullName = String(fallbackProfile?.fullName || "").trim();
    const fallbackPhone = String(fallbackProfile?.phone || "").trim();

    const normalized = addresses.map((address, idx) => {
        const houseNo = String(address?.houseNo || "").trim();
        const street = String(address?.street || "").trim();
        const fullAddress = String(address?.fullAddress || [houseNo, street].filter(Boolean).join(", ") || "").trim();

        const latitude = Number(address?.location?.coordinates?.[1]);
        const longitude = Number(address?.location?.coordinates?.[0]);
        const hasCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude);

        return {
            userId,
            addressId: String(address?.addressId || `addr-${Date.now()}-${idx}`),
            type: ["Home", "Work", "Other"].includes(address?.type) ? address.type : "Home",
            addressType: ["Home", "Work", "Other"].includes(address?.addressType)
                ? address.addressType
                : (["Home", "Work", "Other"].includes(address?.type) ? address.type : "Home"),
            fullName: String(address?.fullName || fallbackFullName || "").trim(),
            phone: String(address?.phone || fallbackPhone || "").trim(),
            houseNo,
            street,
            fullAddress,
            landmark: String(address?.landmark || "").trim(),
            city: String(address?.city || "").trim(),
            district: String(address?.district || "").trim(),
            state: String(address?.state || "").trim(),
            country: String(address?.country || "India").trim(),
            pincode: String(address?.pincode || "").trim(),
            ...(hasCoordinates
                ? {
                        location: {
                            type: "Point",
                            coordinates: [longitude, latitude]
                        }
                    }
                : {}),
            isDefault: Boolean(address?.isDefault)
        };
    });

    const defaultCount = normalized.filter((a) => a.isDefault).length;
    if (normalized.length > 0 && defaultCount === 0) normalized[0].isDefault = true;

    if (defaultCount > 1) {
        let seen = false;
        normalized.forEach((a) => {
            if (a.isDefault && !seen) {
                seen = true;
                return;
            }
            if (a.isDefault && seen) a.isDefault = false;
        });
    }

    return normalized;
};

const toUserPayload = (user) => ({
    id: user._id,
    fullName: user.fullName || user.name || "",
    email: user.email || "",
    phone: user.phone || "",
    profileImage: user.profileImage || "",
    role: user.role || "user",
    isBlocked: Boolean(user.isBlocked),
    unreadNotificationCount: Array.isArray(user.notifications)
        ? user.notifications.filter((note) => !note?.isRead).length
        : 0,
    notifications: Array.isArray(user.notifications)
        ? user.notifications
                .map((note) => {
                    const row = typeof note?.toObject === "function" ? note.toObject() : { ...(note || {}) };
                    return {
                        id: String(row?._id || ""),
                        title: String(row?.title || ""),
                        message: String(row?.message || ""),
                        type: String(row?.type || "SYSTEM"),
                        orderId: String(row?.orderId || ""),
                        complaintId: String(row?.complaintId || ""),
                        isRead: Boolean(row?.isRead),
                        createdAt: row?.createdAt
                    };
                })
                .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
                .slice(0, 50)
        : [],
    addresses: Array.isArray(user.addresses)
        ? user.addresses.map((address) => {
                const row = typeof address?.toObject === "function" ? address.toObject() : { ...(address || {}) };
                return {
                    userId: row?.userId || user?._id,
                    addressId: String(row?.addressId || ""),
                    type: row?.type || row?.addressType || "Home",
                    addressType: row?.addressType || row?.type || "Home",
                    fullName: String(row?.fullName || user?.fullName || user?.name || "").trim(),
                    phone: String(row?.phone || user?.phone || "").trim(),
                    houseNo: String(row?.houseNo || "").trim(),
                    street: String(row?.street || "").trim(),
                    fullAddress: String(row?.fullAddress || [row?.houseNo, row?.street].filter(Boolean).join(", ") || "").trim(),
                    landmark: String(row?.landmark || "").trim(),
                    city: String(row?.city || "").trim(),
                    district: String(row?.district || "").trim(),
                    state: String(row?.state || "").trim(),
                    country: String(row?.country || "India").trim(),
                    pincode: String(row?.pincode || "").trim(),
                    location: row?.location,
                    isDefault: Boolean(row?.isDefault)
                };
            })
        : []
});

const getUserProfile = async (req, res) => {
    try {
        const user = await userModel.findById(req.body.userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        return res.json({ success: true, user: toUserPayload(user) });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
};

const updateUserAddresses = async (req, res) => {
    try {
        const existingUser = await userModel.findById(req.body.userId);
        if (!existingUser) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const safeAddresses = normalizeAddresses(req.body?.addresses || [], existingUser._id, {
            fullName: existingUser.fullName,
            phone: existingUser.phone
        });

        const updatedUser = await userModel.findByIdAndUpdate(
            req.body.userId,
            { addresses: safeAddresses },
            { new: true }
        );

        if (!updatedUser) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.json({ success: true, message: "Addresses updated", user: toUserPayload(updatedUser) });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
};

const listUserNotifications = async (req, res) => {
    try {
        const user = await userModel.findById(req.body.userId).select("notifications");
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const notifications = Array.isArray(user.notifications)
            ? user.notifications
                    .map((note) => ({
                        id: String(note?._id || ""),
                        title: String(note?.title || ""),
                        message: String(note?.message || ""),
                        type: String(note?.type || "SYSTEM"),
                        orderId: String(note?.orderId || ""),
                        complaintId: String(note?.complaintId || ""),
                        isRead: Boolean(note?.isRead),
                        createdAt: note?.createdAt
                    }))
                    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
                    .slice(0, 50)
            : [];

        return res.json({
            success: true,
            data: notifications,
            unreadCount: notifications.filter((item) => !item.isRead).length
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
};

const markUserNotificationsRead = async (req, res) => {
    try {
        const notificationId = String(req.body?.notificationId || "").trim();

        if (notificationId) {
            const updated = await userModel.findOneAndUpdate(
                { _id: req.body.userId, "notifications._id": notificationId },
                { $set: { "notifications.$.isRead": true } },
                { new: true }
            ).select("notifications");

            if (!updated) {
                return res.status(404).json({ success: false, message: "Notification not found" });
            }

            const unreadCount = Array.isArray(updated.notifications)
                ? updated.notifications.filter((item) => !item?.isRead).length
                : 0;

            return res.json({ success: true, message: "Notification marked as read", unreadCount });
        }

        const updated = await userModel.findByIdAndUpdate(
            req.body.userId,
            { $set: { "notifications.$[].isRead": true } },
            { new: true }
        ).select("notifications");

        if (!updated) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.json({ success: true, message: "All notifications marked as read", unreadCount: 0 });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
};

const loginAdmin = async (req, res) => {
    try {
        const { email, password } = req.body;

        const adminEmail = (process.env.ADMIN_EMAIL || "").replace(/"/g, "").trim();
        const adminPassword = (process.env.ADMIN_PASSWORD || "").replace(/"/g, "").trim();

        if (!adminEmail || !adminPassword) {
            return res.status(500).json({ success: false, message: "Admin credentials are not configured" });
        }

        if (email !== adminEmail || password !== adminPassword) {
            return res.status(401).json({ success: false, message: "Invalid admin credentials" });
        }

        const token = jwt.sign(
            { role: "SUPER_ADMIN", email: adminEmail, type: "admin" },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.json({
            success: true,
            token,
            admin: {
                email: adminEmail,
                role: "SUPER_ADMIN"
            }
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
};

const loginUser = async (req, res) => {
    const { email, phone, identifier, password } = req.body;
    try {
        const loginIdentifier = String(identifier || email || phone || "").trim().toLowerCase();
        if (!loginIdentifier || !password) {
            return res.status(400).json({ success: false, message: "Email/phone and password are required" });
        }

        const user = await userModel.findOne({
            $or: [{ email: loginIdentifier }, { phone: loginIdentifier }]
        });

        if (!user) {
            return res.json({ success: false, message: "User does not exist" });
        }

        if (user.isBlocked) {
            return res.status(403).json({ success: false, message: "Your account is blocked" });
        }

        const savedHash = user.passwordHash || user.password;
        const isMatch = await bcrypt.compare(password, savedHash);

        if (!isMatch) {
            return res.json({ success: false, message: "Invalid credentials" });
        }

        const token = createToken(user._id);
        return res.json({ success: true, token, user: toUserPayload(user) });
    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: "Error" });
    }
};

const registerUser = async (req, res) => {
    const { fullName, name, email, phone, password, profileImage, addresses } = req.body;
    try {
        const normalizedFullName = String(fullName || name || "").trim();
        const normalizedEmail = String(email || "").trim().toLowerCase();
        const normalizedPhone = String(phone || "").trim();

        if (!normalizedFullName || !normalizedEmail || !normalizedPhone || !password) {
            return res.status(400).json({ success: false, message: "fullName, email, phone and password are required" });
        }

        const exists = await userModel.findOne({
            $or: [{ email: normalizedEmail }, { phone: normalizedPhone }]
        });
        if (exists) {
            return res.json({ success: false, message: "User with email or phone already exists" });
        }

        if (!validator.isEmail(normalizedEmail)) {
            return res.json({ success: false, message: "Please enter a valid email" });
        }
        if (!validator.isMobilePhone(normalizedPhone, "any")) {
            return res.json({ success: false, message: "Please enter a valid phone" });
        }
        if (password.length < 8) {
            return res.json({ success: false, message: "Please enter a strong password" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        let parsedAddresses = [];
        if (typeof addresses === "string") {
            try {
                parsedAddresses = JSON.parse(addresses);
            } catch {
                parsedAddresses = [];
            }
        } else {
            parsedAddresses = addresses;
        }

        const userId = new mongoose.Types.ObjectId();
        const safeAddresses = normalizeAddresses(parsedAddresses, userId, {
            fullName: normalizedFullName,
            phone: normalizedPhone
        });

        const newUser = new userModel({
            _id: userId,
            fullName: normalizedFullName,
            email: normalizedEmail,
            phone: normalizedPhone,
            passwordHash: hashedPassword,
            profileImage: String(profileImage || "").trim(),
            role: "user",
            isBlocked: false,
            addresses: safeAddresses,
            name: normalizedFullName,
            password: hashedPassword
        });

        const user = await newUser.save();
        const token = createToken(user._id);
        return res.status(201).json({ success: true, token, user: toUserPayload(user) });
    } catch (error) {
        console.log(error);
        return res.json({ success: false, message: "Error" });
    }
};

const registerRestaurant = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            phone,
            housePlotNumber,
            street,
            district,
            city,
            state,
            pincode
        } = req.body;

        if (!name || !email || !password || !phone || !housePlotNumber || !street || !district || !state || !pincode) {
            return res.status(400).json({ success: false, message: "Please fill all required restaurant signup fields" });
        }

        if (!req.file) {
            return res.status(400).json({ success: false, message: "Restaurant logo is required" });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({ success: false, message: "Please enter a valid email" });
        }

        if (password.length < 8) {
            return res.status(400).json({ success: false, message: "Please enter a strong password" });
        }

        const exists = await restaurantModel.findOne({ email });
        if (exists) {
            return res.status(409).json({ success: false, message: "Restaurant already exists" });
        }

        const phoneExists = await restaurantModel.findOne({ phone });
        if (phoneExists) {
            return res.status(409).json({ success: false, message: "Phone number already registered" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const normalizedCity = String(city || district || "").trim().toLowerCase();

        const restaurant = await restaurantModel.create({
            name,
            email,
            password: hashedPassword,
            phone: phone || "",
            city: normalizedCity,
            address: {
                housePlotNumber,
                street,
                district,
                city: String(city || district || "").trim(),
                state,
                pincode
            },
            logo: req.file.filename,
            status: "PENDING_APPROVAL"
        });

        const token = createRestaurantToken(restaurant._id);

        return res.status(201).json({
            success: true,
            message: "Restaurant signup successful. Waiting for admin approval.",
            token,
            restaurant: {
                id: restaurant._id,
                name: restaurant.name,
                email: restaurant.email,
                phone: restaurant.phone,
                address: formatAddress(restaurant.address),
                addressDetails: restaurant.address,
                logo: restaurant.logo,
                status: restaurant.status
            }
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
};

const loginRestaurant = async (req, res) => {
    try {
        const { identifier, password } = req.body;

        if (!identifier || !password) {
            return res.status(400).json({ success: false, message: "Email/phone and password are required" });
        }

        const restaurant = await restaurantModel.findOne({
            $or: [{ email: identifier }, { phone: identifier }]
        });
        if (!restaurant) {
            return res.status(404).json({ success: false, message: "Restaurant does not exist" });
        }

        const isMatch = await bcrypt.compare(password, restaurant.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }

        const token = createRestaurantToken(restaurant._id);

        return res.json({
            success: true,
            token,
            restaurant: {
                id: restaurant._id,
                name: restaurant.name,
                email: restaurant.email,
                phone: restaurant.phone,
                address: formatAddress(restaurant.address),
                addressDetails: restaurant.address,
                logo: restaurant.logo,
                status: restaurant.status
            }
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
};

export {
    loginUser,
    registerUser,
    loginAdmin,
    registerRestaurant,
    loginRestaurant,
    getUserProfile,
    updateUserAddresses,
    listUserNotifications,
    markUserNotificationsRead,
    listUserSupportTickets,
    getUserSupportTicketMessages,
    sendUserSupportTicketMessage
};

const listUserSupportTickets = async (req, res) => {
    try {
        const requesterUserId = String(req.body?.userId || req.userId || "").trim();
        if (!requesterUserId) {
            return res.status(401).json({ success: false, message: "User authorization required" });
        }

        const complaints = await complaintModel
            .find({ userId: requesterUserId })
            .sort({ updatedAt: -1 })
            .limit(300)
            .lean();

        const restaurantIds = [...new Set(complaints.map((row) => String(row?.restaurantId || "").trim()).filter(Boolean))];
        const restaurants = restaurantIds.length
            ? await restaurantModel.find({ _id: { $in: restaurantIds } }).select("name").lean()
            : [];

        const restaurantNameMap = new Map(
            restaurants.map((restaurant) => [String(restaurant?._id || ""), String(restaurant?.name || "Restaurant")])
        );

        const data = complaints.map((row) => {
            const history = Array.isArray(row?.supportMessages) ? row.supportMessages : [];
            const lastHistoryMessage = history.length ? String(history[history.length - 1]?.message || "") : "";
            return {
                id: String(row?._id || ""),
                ticketId: `TKT-${String(row?._id || "").slice(-6).toUpperCase()}`,
                orderId: String(row?.orderId || ""),
                category: String(row?.category || "OTHER"),
                status: String(row?.status || "OPEN"),
                target: String(row?.target || "ADMIN"),
                restaurantId: String(row?.restaurantId || ""),
                restaurantName: restaurantNameMap.get(String(row?.restaurantId || "").trim()) || "-",
                messageCount: history.length,
                lastMessage: lastHistoryMessage || String(row?.message || ""),
                updatedAt: row?.updatedAt,
                createdAt: row?.createdAt
            };
        });

        return res.json({ success: true, data });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
};

const getUserSupportTicketMessages = async (req, res) => {
    try {
        const requesterUserId = String(req.body?.userId || req.userId || "").trim();
        const ticketId = String(req.params?.id || "").trim();

        if (!requesterUserId) {
            return res.status(401).json({ success: false, message: "User authorization required" });
        }

        if (!ticketId) {
            return res.status(400).json({ success: false, message: "Ticket id is required" });
        }

        const complaint = await complaintModel.findOne({ _id: ticketId, userId: requesterUserId }).lean();
        if (!complaint) {
            return res.status(404).json({ success: false, message: "Ticket not found" });
        }

        const restaurant = complaint?.restaurantId
            ? await restaurantModel.findById(complaint.restaurantId).select("name").lean()
            : null;

        const history = Array.isArray(complaint?.supportMessages) ? complaint.supportMessages : [];
        const messages = [...history]
            .sort((a, b) => new Date(a?.createdAt || 0).getTime() - new Date(b?.createdAt || 0).getTime())
            .map((item) => ({
                id: String(item?._id || ""),
                senderType: String(item?.senderType || "system"),
                senderName: String(item?.senderName || ""),
                message: String(item?.message || ""),
                channel: String(item?.channel || "SUPPORT"),
                createdAt: item?.createdAt || null
            }));

        const fallback = String(complaint?.message || "").trim();
        if (fallback && !messages.length) {
            messages.push({
                id: "legacy-initial",
                senderType: "user",
                senderName: "You",
                message: fallback,
                channel: "SUPPORT",
                createdAt: complaint?.createdAt || null
            });
        }

        return res.json({
            success: true,
            data: {
                ticket: {
                    id: String(complaint?._id || ""),
                    ticketId: `TKT-${String(complaint?._id || "").slice(-6).toUpperCase()}`,
                    orderId: String(complaint?.orderId || ""),
                    category: String(complaint?.category || "OTHER"),
                    status: String(complaint?.status || "OPEN"),
                    target: String(complaint?.target || "ADMIN"),
                    restaurantName: String(restaurant?.name || "-")
                },
                messages
            }
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
};

const sendUserSupportTicketMessage = async (req, res) => {
    try {
        const requesterUserId = String(req.body?.userId || req.userId || "").trim();
        const ticketId = String(req.params?.id || "").trim();
        const message = String(req.body?.message || "").trim();

        if (!requesterUserId) {
            return res.status(401).json({ success: false, message: "User authorization required" });
        }
        if (!ticketId) {
            return res.status(400).json({ success: false, message: "Ticket id is required" });
        }
        if (!message) {
            return res.status(400).json({ success: false, message: "Message is required" });
        }

        const [complaint, user] = await Promise.all([
            complaintModel.findOne({ _id: ticketId, userId: requesterUserId }),
            userModel.findById(requesterUserId).select("fullName name")
        ]);

        if (!complaint) {
            return res.status(404).json({ success: false, message: "Ticket not found" });
        }

        if (!Array.isArray(complaint.supportMessages)) {
            complaint.supportMessages = [];
        }

        complaint.supportMessages.push({
            senderType: "user",
            senderId: requesterUserId,
            senderName: String(user?.fullName || user?.name || "Customer"),
            message,
            channel: "SUPPORT",
            createdAt: new Date()
        });

        if (String(complaint.status || "").toUpperCase() === "CLOSED") {
            complaint.status = "IN_PROGRESS";
        }

        await complaint.save();
        return res.json({ success: true, message: "Message sent", data: { id: String(complaint._id || "") } });
    } catch (error) {
        console.log(error);
        return res.status(500).json({ success: false, message: "Error" });
    }
};