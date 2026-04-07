import diningBookingModel from "../models/diningBookingModel.js";

const resolveTableType = (guests) => {
  const n = Number(guests || 0);
  if (n <= 2) return "2_SEATER";
  if (n <= 4) return "4_SEATER";
  if (n <= 6) return "6_SEATER";
  if (n <= 8) return "8_SEATER";
  return "8_PLUS";
};

const listRestaurantDiningBookings = async (req, res) => {
  try {
    const bookings = await diningBookingModel
      .find({ restaurantId: req.auth.id })
      .sort({ bookingDate: 1, appointmentSlot: 1, bookingTime: 1, createdAt: -1 });

    return res.json({ success: true, data: bookings });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const addRestaurantDiningBooking = async (req, res) => {
  try {
    const { customerName, phone, tableNumber, tableType, bookingDate, bookingTime, appointmentSlot, guests, status, notes } = req.body;
    const resolvedTime = (bookingTime || "").trim() || (appointmentSlot || "").split("-")[0]?.trim() || "";

    if (!customerName || !tableNumber || !bookingDate || !resolvedTime || !guests) {
      return res.status(400).json({ success: false, message: "Missing required booking fields" });
    }

    const booking = await diningBookingModel.create({
      restaurantId: req.auth.id,
      customerName,
      phone: phone || "",
      tableNumber,
      tableType: tableType || resolveTableType(guests),
      bookingDate,
      bookingTime: resolvedTime,
      appointmentSlot: appointmentSlot || "",
      guests: Number(guests),
      status: status || "BOOKED",
      notes: notes || ""
    });

    return res.status(201).json({ success: true, message: "Dining booking added", data: booking });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const updateRestaurantDiningBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const allowed = ["customerName", "phone", "tableNumber", "tableType", "bookingDate", "bookingTime", "appointmentSlot", "guests", "status", "notes"];
    const payload = {};

    for (const key of allowed) {
      if (key in req.body) payload[key] = req.body[key];
    }

    if ("guests" in payload) {
      payload.guests = Number(payload.guests);
      if (!("tableType" in payload)) {
        payload.tableType = resolveTableType(payload.guests);
      }
    }

    if ((!payload.bookingTime || !String(payload.bookingTime).trim()) && payload.appointmentSlot) {
      payload.bookingTime = String(payload.appointmentSlot).split("-")[0]?.trim() || payload.bookingTime;
    }

    const booking = await diningBookingModel.findOneAndUpdate(
      { _id: id, restaurantId: req.auth.id },
      payload,
      { new: true }
    );

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    return res.json({ success: true, message: "Dining booking updated", data: booking });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const removeRestaurantDiningBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await diningBookingModel.findOneAndDelete({ _id: id, restaurantId: req.auth.id });

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    return res.json({ success: true, message: "Dining booking deleted" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

export {
  listRestaurantDiningBookings,
  addRestaurantDiningBooking,
  updateRestaurantDiningBooking,
  removeRestaurantDiningBooking
};
