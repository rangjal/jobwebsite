# Backend Setup Guide (Node.js/Express)

Follow these steps to set up a basic Node.js/Express backend for your JOB-PORTAL project:

## 1. Prerequisites
- [Node.js](https://nodejs.org/) (v16 or above recommended)
- [npm](https://www.npmjs.com/) (comes with Node.js)

## 2. Initialize the Backend Project
```sh
mkdir backend
cd backend
npm init -y
```

## 3. Install Dependencies
```sh
npm install express cors dotenv
```

## 4. Create Basic Server
Create a file named `index.js` in the `backend` folder with the following content:
```js
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Backend is running!');
});

app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
});
```

## 5. Run the Server
```sh
node index.js
```

## 6. Next Steps
- Add routes for jobs, users, authentication, etc.
- Connect to a database (e.g., MongoDB, PostgreSQL)
- Use environment variables for sensitive data (see `.env` file)

---
For more advanced features, consider using frameworks like [Express Generator](https://expressjs.com/en/starter/generator.html) or integrating with ORMs like [Sequelize](https://sequelize.org/) or [Mongoose](https://mongoosejs.com/).
