require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const loginRouter        = require('./routes/login');
const companyRouter      = require('./routes/company');
const customerRouter     = require('./routes/customer');
const docketRouter       = require('./routes/docket');
const documentRouter     = require('./routes/document');
const customerDataRouter = require('./routes/customerData');
const dashboardRouter    = require('./routes/dashboard');
const userRouter         = require('./routes/user');

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve company logos as static files
app.use('/companylogo', express.static(path.join(__dirname, 'uploads', 'companylogo')));

// API routes — mirror the .NET route convention: /api/{Controller}/{Action}
app.use('/api/Login',        loginRouter);
app.use('/api/Company',      companyRouter);
app.use('/api/Customer',     customerRouter);
app.use('/api/Docket',       docketRouter);
app.use('/api/Document',     documentRouter);
app.use('/api/CustomerData', customerDataRouter);
app.use('/api/Dashboard',    dashboardRouter);
app.use('/api/User',         userRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`DocBox Node.js API running on http://localhost:${PORT}`);
});
