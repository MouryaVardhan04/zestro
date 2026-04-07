# Zestro

> A scalable food delivery platform with user, delivery partner, restaurant, and admin modules.

---

## 🌟 Features

### 👤 User
- **Browse restaurants by city:** Easily find available restaurants based on your location.
- **Place orders:** Seamless cart management and order placement.
- **Track order status:** Real-time updates from preparation to delivery.

### 🛵 Delivery Partner
- **Login and verification system:** Secure access for authorized delivery personnel.
- **Online/offline toggle:** Manage availability for receiving orders.
- **Receive order requests via popup:** Dynamic 20-second timer for incoming delivery assignments.
- **Accept/reject orders:** Flexible options to manage workload.
- **Update order status:** Real-time tracking capabilities (picked up, delivered).
- **View earnings dashboard:** Integrated dashboard to track daily/weekly earnings.

### 🏪 Restaurant
- **Manage orders:** Streamlined dashboard for handling incoming requests.
- **Mark orders as ready:** Notify delivery partners instantly when food is prepared.
- **View assigned delivery partner details:** Seamless coordination with assigned riders.

### 🛠️ Admin
- **Verify delivery partners:** Comprehensive onboarding and approval system.
- **Manage users, restaurants, and orders:** Centralized control over platform operations.
- **Monitor system activity:** High-level overview of platform health and metrics.

---

## ✨ Unique Features
- **Popup-based delivery assignment system:** Intelligent dispatching featuring a 20-second timeout mechanism.
- **Role-based authentication and authorization:** Secure, isolated access across four separate modules.
- **City-based filtering:** Initial version focuses on reliable local discovery before GPS integration.
- **Status-driven UI updates:** Dynamic workflow ensuring all parties stay synced.

---

## 💻 Tech Stack

### Frontend
- **React.js**

### Backend
- **Node.js, Express.js**

### Database
- **MongoDB**

### Authentication
- **JWT (JSON Web Tokens)**

### Other Tools
- **Socket.io** (Planned for future real-time features)
- **Google Maps API** (Planned for location tracking)

---

## 📂 Project Structure

The repository is modularized into distinct directories for optimal separation of concerns:

```text
zestro/
├── admin/          # Admin dashboard frontend
├── client/         # User facing frontend
├── delivery/       # Delivery partner frontend
├── restaurant/     # Restaurant portal frontend
└── server/         # Node.js/Express backend API
```

---

## 🚀 Installation & Setup

Follow these steps to set up the Zestro platform locally:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/MouryaVardhan04/food-delivery-app.git
   cd food-delivery-app
   ```

2. **Install dependencies for each module:**
   Navigate into each directory and run `npm install`:
   ```bash
   # Server
   cd server && npm install
   
   # Frontend apps
   cd ../client && npm install
   cd ../admin && npm install
   cd ../delivery && npm install
   cd ../restaurant && npm install
   ```

3. **Run backend and frontend:**
   You will need multiple terminal instances to run all services simultaneously.
   ```bash
   # Terminal 1: Backend
   cd server
   npm start
   
   # Terminal 2: Client
   cd client
   npm start
   
   # Terminal 3: Admin
   cd admin
   npm start
   
   # Terminal 4: Delivery
   cd delivery
   npm start
   
   # Terminal 5: Restaurant
   cd restaurant
   npm start
   ```

---

## 🔐 Environment Variables

Ensure you create a `.env` file in the `server/` directory and configure the following required environment variables:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
```

*(Note: Additional environment variables may be required depending on module-specific configurations.)*

---

## 🔄 Workflow

The system operates on an automated, status-driven workflow:

1. **User places order** → Order registered in database.
2. **Restaurant prepares** → Restaurant receives notification and begins preparation.
3. **Marks ready** → Restaurant updates status to 'Ready'.
4. **Delivery partner receives popup** → Nearest available partner gets a 20s notification window.
5. **Accepts** → Partner accepts the delivery assignment.
6. **Picks up** → Partner confirms collection at the restaurant.
7. **Delivers** → Partner completes drop-off.
8. **User sees updates** → Real-time status reflection on the user app throughout the process.

---

## 📡 API Overview (Basic)

Here is a high-level overview of essential REST endpoints:

- **Auth APIs:**
  - `POST /api/auth/register`
  - `POST /api/auth/login`
- **Order APIs:**
  - `POST /api/orders/create`
  - `GET /api/orders/:id`
  - `PUT /api/orders/:id/status`
- **Delivery Partner APIs:**
  - `POST /api/delivery/availability`
  - `PUT /api/delivery/orders/accept`

---

## 🔮 Future Enhancements

- **Real-time tracking:** Implementing Socket.io for instantaneous location updates.
- **AI-based fraud detection:** Identifying anomalies in transactions and user behavior.
- **Route optimization:** Providing the most efficient travel paths for delivery partners.
- **Payment gateway integration:** Supporting diverse and secure transaction methods.

---

## 👨‍💻 Author

**MouryaVardhan04**
