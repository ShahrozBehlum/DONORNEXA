# 🩸 DonorNexa – Blood Donation Management System

**Connecting Donors. Saving Lives.**

DonorNexa is a MERN Stack-based blood donation management system designed to connect blood donors with people in need. It helps users find compatible blood donors, manage blood donation requests, and make the blood donation process easier, faster, and more accessible.

## 🚀 Features

- **User Authentication:** Secure registration and login using JWT authentication.
- **Donor Management:** Register as a blood donor and manage donor information.
- **Blood Group Filtering:** Find donors based on specific blood groups.
- **Blood Compatibility:** Check compatible blood groups for red blood cell donation.
- **Donation Requests:** Create and manage blood donation requests.
- **Admin Management:** Manage users and handle blocked accounts.
- **Protected Routes:** Restrict access to authorized users using authentication middleware.
- **Responsive Interface:** User-friendly interface for different screen sizes.

## 🛠️ Tech Stack

**Frontend**
- React.js
- JavaScript
- HTML5
- CSS3 / Tailwind CSS (depending on your implementation)

**Backend**
- Node.js
- Express.js

**Database**
- MongoDB
- Mongoose

**Authentication**
- JSON Web Token (JWT)
- Password Hashing (if implemented)

**Tools**
- Git & GitHub
- VS Code
- Postman

## 📁 Project Structure

```text
DonorNexa/
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── models/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── utils/
│   ├── config/
│   └── package.json
│
├── .gitignore
└── README.md
```

*Note: Adjust the folder structure above to match your actual project.*

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/ShahrozBehlum/DONORNEXA.git
```

### 2. Navigate to the Project

```bash
cd DONORNEXA
```

### 3. Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Start the backend:

```bash
npm run dev
```

### 4. Setup Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

## 🔐 Environment Variables

The backend requires the following environment variables:

| Variable | Description |
|---|---|
| PORT | Backend server port |
| MONGO_URI | MongoDB connection string |
| JWT_SECRET | Secret key for JWT authentication |

Never upload your actual `.env` file or expose your database credentials and secret keys on GitHub.

## 🩸 Blood Group Compatibility

DonorNexa uses ABO and Rh blood group compatibility rules for red blood cell donation to help identify compatible donor-recipient combinations.

The system considers the following blood groups:

- A+
- A-
- B+
- B-
- AB+
- AB-
- O+
- O-

**Important:** The application's compatibility feature is informational. Actual blood transfusions require professional blood typing, antibody screening, and crossmatching by qualified medical professionals.

## 🎯 Project Objectives

- Make blood donor discovery easier.
- Connect donors with people requiring blood.
- Improve access to blood donation information.
- Provide blood group compatibility information.
- Manage donation requests through a centralized platform.

## 🔮 Future Improvements

- Email and SMS notifications.
- Real-time donor availability.
- Location-based donor search.
- Blood donation history.
- Deployment with a live database.
- Improved analytics and reporting.

## 👨‍💻 Developer

**Shahroz Behlum**

- GitHub: [@ShahrozBehlum](https://github.com/ShahrozBehlum)
- LinkedIn: [Shahroz Behlum](https://www.linkedin.com/in/shahroz-behlum-986b51297/)

## 📄 License

This project is developed for educational and academic purposes. A license can be added to define permissions for reuse and distribution.

---

**DonorNexa – Connecting Donors. Saving Lives. 🩸**
