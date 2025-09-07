// server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/payroll_system', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Employee Schema
const employeeSchema = new mongoose.Schema({
  employeeId: { type: String, unique: true, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, unique: true, required: true },
  phone: { type: String, required: true },
  department: { type: String, required: true },
  position: { type: String, required: true },
  hireDate: { type: Date, required: true },
  salary: { type: Number, required: true },
  payType: { type: String, enum: ['hourly', 'salary', 'commission'], default: 'salary' },
  status: { type: String, enum: ['active', 'inactive', 'terminated'], default: 'active' },
  bankAccount: {
    accountNumber: String,
    routingNumber: String,
    bankName: String
  },
  taxInfo: {
    ssn: String,
    taxId: String,
    filingStatus: String,
    allowances: Number
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String
  }
}, { timestamps: true });

// Payroll Schema
const payrollSchema = new mongoose.Schema({
  employeeId: { type: String, required: true },
  payPeriod: {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true }
  },
  hoursWorked: { type: Number, default: 0 },
  overtimeHours: { type: Number, default: 0 },
  grossPay: { type: Number, required: true },
  deductions: {
    federalTax: { type: Number, default: 0 },
    stateTax: { type: Number, default: 0 },
    socialSecurity: { type: Number, default: 0 },
    medicare: { type: Number, default: 0 },
    healthInsurance: { type: Number, default: 0 },
    retirement401k: { type: Number, default: 0 },
    other: { type: Number, default: 0 }
  },
  bonuses: { type: Number, default: 0 },
  netPay: { type: Number, required: true },
  payrollStatus: { type: String, enum: ['draft', 'processed', 'paid'], default: 'draft' },
  processedDate: Date,
  paidDate: Date
}, { timestamps: true });

// Attendance Schema
const attendanceSchema = new mongoose.Schema({
  employeeId: { type: String, required: true },
  date: { type: Date, required: true },
  clockIn: Date,
  clockOut: Date,
  hoursWorked: { type: Number, default: 0 },
  status: { type: String, enum: ['present', 'absent', 'late', 'half-day'], default: 'present' },
  notes: String
}, { timestamps: true });

// Leave Schema
const leaveSchema = new mongoose.Schema({
  employeeId: { type: String, required: true },
  leaveType: { type: String, enum: ['vacation', 'sick', 'personal', 'maternity', 'emergency'], required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  days: { type: Number, required: true },
  reason: String,
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  approvedBy: String,
  approvalDate: Date
}, { timestamps: true });

// User Schema for Authentication
const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'hr', 'manager', 'employee'], default: 'employee' },
  employeeId: String,
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Models
const Employee = mongoose.model('Employee', employeeSchema);
const Payroll = mongoose.model('Payroll', payrollSchema);
const Attendance = mongoose.model('Attendance', attendanceSchema);
const Leave = mongoose.model('Leave', leaveSchema);
const User = mongoose.model('User', userSchema);

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.sendStatus(401);
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret', (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Payroll Calculation Utility
const calculatePayroll = (employee, hoursWorked, overtimeHours = 0, bonuses = 0) => {
  let grossPay = 0;
  
  if (employee.payType === 'hourly') {
    const regularPay = Math.min(hoursWorked, 40) * employee.salary;
    const overtimePay = overtimeHours * employee.salary * 1.5;
    grossPay = regularPay + overtimePay;
  } else {
    grossPay = employee.salary / 26; // Bi-weekly salary
  }
  
  grossPay += bonuses;
  
  // Tax calculations (simplified - in real app, use tax tables)
  const federalTax = grossPay * 0.12; // 12% federal tax
  const stateTax = grossPay * 0.05; // 5% state tax
  const socialSecurity = grossPay * 0.062; // 6.2%
  const medicare = grossPay * 0.0145; // 1.45%
  
  const totalDeductions = federalTax + stateTax + socialSecurity + medicare;
  const netPay = grossPay - totalDeductions;
  
  return {
    grossPay,
    deductions: {
      federalTax,
      stateTax,
      socialSecurity,
      medicare,
      healthInsurance: 0,
      retirement401k: 0,
      other: 0
    },
    netPay
  };
};

// Routes

// Authentication Routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password, role, employeeId } = req.body;
    
    // Check if user exists
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }
    
    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // Create user
    const user = new User({
      username,
      email,
      password: hashedPassword,
      role,
      employeeId
    });
    
    await user.save();
    
    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'your_jwt_secret',
      { expiresIn: '24h' }
    );
    
    res.status(201).json({
      message: 'User created successfully',
      token,
      user: { id: user._id, username, email, role }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error creating user', error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'your_jwt_secret',
      { expiresIn: '24h' }
    );
    
    res.json({
      message: 'Login successful',
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error logging in', error: error.message });
  }
});

// Employee Routes
app.get('/api/employees', authenticateToken, async (req, res) => {
  try {
    const employees = await Employee.find({ status: 'active' }).select('-bankAccount.accountNumber -taxInfo.ssn');
    res.json(employees);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching employees', error: error.message });
  }
});

app.post('/api/employees', authenticateToken, async (req, res) => {
  try {
    const employee = new Employee(req.body);
    await employee.save();
    res.status(201).json({ message: 'Employee created successfully', employee });
  } catch (error) {
    res.status(500).json({ message: 'Error creating employee', error: error.message });
  }
});

app.put('/api/employees/:id', authenticateToken, async (req, res) => {
  try {
    const employee = await Employee.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.json({ message: 'Employee updated successfully', employee });
  } catch (error) {
    res.status(500).json({ message: 'Error updating employee', error: error.message });
  }
});

// Payroll Routes
app.get('/api/payroll', authenticateToken, async (req, res) => {
  try {
    const { employeeId, startDate, endDate } = req.query;
    let query = {};
    
    if (employeeId) query.employeeId = employeeId;
    if (startDate && endDate) {
      query['payPeriod.startDate'] = { $gte: new Date(startDate) };
      query['payPeriod.endDate'] = { $lte: new Date(endDate) };
    }
    
    const payrolls = await Payroll.find(query).sort({ createdAt: -1 });
    res.json(payrolls);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching payroll', error: error.message });
  }
});

app.post('/api/payroll/calculate', authenticateToken, async (req, res) => {
  try {
    const { employeeId, payPeriod, hoursWorked, overtimeHours, bonuses } = req.body;
    
    const employee = await Employee.findOne({ employeeId });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    
    const payrollData = calculatePayroll(employee, hoursWorked, overtimeHours, bonuses);
    
    const payroll = new Payroll({
      employeeId,
      payPeriod,
      hoursWorked,
      overtimeHours,
      bonuses,
      ...payrollData
    });
    
    await payroll.save();
    
    res.status(201).json({ message: 'Payroll calculated successfully', payroll });
  } catch (error) {
    res.status(500).json({ message: 'Error calculating payroll', error: error.message });
  }
});

// Attendance Routes
app.post('/api/attendance/clockin', authenticateToken, async (req, res) => {
  try {
    const { employeeId } = req.body;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Check if already clocked in today
    const existingAttendance = await Attendance.findOne({
      employeeId,
      date: { $gte: today, $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000) }
    });
    
    if (existingAttendance && existingAttendance.clockIn) {
      return res.status(400).json({ message: 'Already clocked in today' });
    }
    
    const attendance = existingAttendance || new Attendance({
      employeeId,
      date: new Date()
    });
    
    attendance.clockIn = new Date();
    await attendance.save();
    
    res.json({ message: 'Clocked in successfully', attendance });
  } catch (error) {
    res.status(500).json({ message: 'Error clocking in', error: error.message });
  }
});

app.post('/api/attendance/clockout', authenticateToken, async (req, res) => {
  try {
    const { employeeId } = req.body;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const attendance = await Attendance.findOne({
      employeeId,
      date: { $gte: today, $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000) },
      clockIn: { $exists: true },
      clockOut: { $exists: false }
    });
    
    if (!attendance) {
      return res.status(400).json({ message: 'No clock-in record found for today' });
    }
    
    attendance.clockOut = new Date();
    attendance.hoursWorked = (attendance.clockOut - attendance.clockIn) / (1000 * 60 * 60); // Convert to hours
    await attendance.save();
    
    res.json({ message: 'Clocked out successfully', attendance });
  } catch (error) {
    res.status(500).json({ message: 'Error clocking out', error: error.message });
  }
});

// Leave Management Routes
app.get('/api/leaves', authenticateToken, async (req, res) => {
  try {
    const { employeeId, status } = req.query;
    let query = {};
    
    if (employeeId) query.employeeId = employeeId;
    if (status) query.status = status;
    
    const leaves = await Leave.find(query).sort({ createdAt: -1 });
    res.json(leaves);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching leaves', error: error.message });
  }
});

app.post('/api/leaves', authenticateToken, async (req, res) => {
  try {
    const leave = new Leave(req.body);
    await leave.save();
    res.status(201).json({ message: 'Leave request submitted successfully', leave });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting leave request', error: error.message });
  }
});

app.put('/api/leaves/:id/approve', authenticateToken, async (req, res) => {
  try {
    const { approvedBy } = req.body;
    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      { 
        status: 'approved',
        approvedBy,
        approvalDate: new Date()
      },
      { new: true }
    );
    
    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }
    
    res.json({ message: 'Leave approved successfully', leave });
  } catch (error) {
    res.status(500).json({ message: 'Error approving leave', error: error.message });
  }
});

// Dashboard/Reports Routes
app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
  try {
    const totalEmployees = await Employee.countDocuments({ status: 'active' });
    const pendingLeaves = await Leave.countDocuments({ status: 'pending' });
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    
    const monthlyPayroll = await Payroll.aggregate([
      {
        $match: {
          'payPeriod.startDate': {
            $gte: new Date(currentYear, currentMonth - 1, 1),
            $lt: new Date(currentYear, currentMonth, 1)
          }
        }
      },
      {
        $group: {
          _id: null,
          totalGrossPay: { $sum: '$grossPay' },
          totalNetPay: { $sum: '$netPay' }
        }
      }
    ]);
    
    res.json({
      totalEmployees,
      pendingLeaves,
      monthlyPayroll: monthlyPayroll[0] || { totalGrossPay: 0, totalNetPay: 0 }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching dashboard stats', error: error.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;