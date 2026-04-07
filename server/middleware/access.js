import jwt from "jsonwebtoken";

const extractToken = (req) => {
  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }
  return req.headers.token || "";
};

const parseAuth = (req) => {
  const token = extractToken(req);
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
};

const requireAdmin = (req, res, next) => {
  const payload = parseAuth(req);
  if (!payload || payload.type !== "admin") {
    return res.status(401).json({ success: false, message: "Admin authorization required" });
  }
  req.auth = payload;
  next();
};

const requireRestaurant = (req, res, next) => {
  const payload = parseAuth(req);
  if (!payload || payload.type !== "restaurant" || !payload.id) {
    return res.status(401).json({ success: false, message: "Restaurant authorization required" });
  }
  req.auth = payload;
  next();
};

const requireDeliveryPartner = (req, res, next) => {
  const payload = parseAuth(req);
  if (!payload || payload.type !== "delivery_partner" || !payload.id) {
    return res.status(401).json({ success: false, message: "Delivery partner authorization required" });
  }
  req.auth = payload;
  next();
};

export { parseAuth, requireAdmin, requireRestaurant, requireDeliveryPartner };
