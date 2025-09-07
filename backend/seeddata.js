// seedDatabase.js - Run this script to populate your MongoDB with sample data
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

// MongoDB Connection
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/payroll_system', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB Connected');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
    process.exit(1);
  }
};

// Define Schemas (same as in server.js)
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

const attendanceSchema = new mongoose.Schema({
  employeeId: { type: String, required: true },
  date: { type: Date, required: true },
  clockIn: Date,
  clockOut: Date,
  hoursWorked: { type: Number, default: 0 },
  status: { type: String, enum: ['present', 'absent', 'late', 'half-day'], default: 'present' },
  notes: String
}, { timestamps: true });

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

// Seed Data
const seedUsers = async () => {
  console.log('🔄 Seeding Users...');
  
  const users = [
    {
      username: 'admin',
      email: 'admin@demo.com',
      password: await bcrypt.hash('password', 10),
      role: 'admin'
    },
    {
      username: 'hr_manager',
      email: 'hr@demo.com',
      password: await bcrypt.hash('password', 10),
      role: 'hr',
      employeeId: 'EMP002'
    },
    {
      username: 'john_doe',
      email: 'john.doe@demo.com',
      password: await bcrypt.hash('password', 10),
      role: 'employee',
      employeeId: 'EMP001'
    },
    {
      username: 'jane_smith',
      email: 'jane.smith@demo.com',
      password: await bcrypt.hash('password', 10),
      role: 'manager',
      employeeId: 'EMP002'
    }
  ];

  await User.deleteMany({});
  await User.insertMany(users);
  console.log('✅ Users seeded successfully');
};

const seedEmployees = async () => {
  console.log('🔄 Seeding Employees...');
  
  const employees = [
    {
      employeeId: 'EMP001',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@company.com',
      phone: '+1-555-0101',
      department: 'Engineering',
      position: 'Senior Software Developer',
      hireDate: new Date('2022-01-15'),
      salary: 95000,
      payType: 'salary',
      status: 'active',
      bankAccount: {
        accountNumber: '****1234',
        routingNumber: '021000021',
        bankName: 'Chase Bank'
      },
      taxInfo: {
        ssn: '***-**-1234',
        taxId: 'TX001',
        filingStatus: 'married',
        allowances: 2
      },
      address: {
        street: '123 Main St',
        city: 'San Francisco',
        state: 'CA',
        zipCode: '94105'
      }
    },
    {
      employeeId: 'EMP002',
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@company.com',
      phone: '+1-555-0102',
      department: 'HR',
      position: 'HR Manager',
      hireDate: new Date('2021-03-10'),
      salary: 75000,
      payType: 'salary',
      status: 'active',
      bankAccount: {
        accountNumber: '****5678',
        routingNumber: '021000021',
        bankName: 'Bank of America'
      },
      taxInfo: {
        ssn: '***-**-5678',
        taxId: 'TX002',
        filingStatus: 'single',
        allowances: 1
      },
      address: {
        street: '456 Oak Ave',
        city: 'San Francisco',
        state: 'CA',
        zipCode: '94110'
      }
    },
    {
      employeeId: 'EMP003',
      firstName: 'Michael',
      lastName: 'Johnson',
      email: 'michael.johnson@company.com',
      phone: '+1-555-0103',
      department: 'Finance',
      position: 'Senior Accountant',
      hireDate: new Date('2020-06-20'),
      salary: 68000,
      payType: 'salary',
      status: 'active',
      bankAccount: {
        accountNumber: '****9012',
        routingNumber: '021000021',
        bankName: 'Wells Fargo'
      },
      taxInfo: {
        ssn: '***-**-9012',
        taxId: 'TX003',
        filingStatus: 'married',
        allowances: 3
      },
      address: {
        street: '789 Pine St',
        city: 'San Jose',
        state: 'CA',
        zipCode: '95112'
      }
    },
    {
      employeeId: 'EMP004',
      firstName: 'Sarah',
      lastName: 'Wilson',
      email: 'sarah.wilson@company.com',
      phone: '+1-555-0104',
      department: 'Marketing',
      position: 'Marketing Specialist',
      hireDate: new Date('2023-02-01'),
      salary: 58000,
      payType: 'salary',
      status: 'active',
      bankAccount: {
        accountNumber: '****3456',
        routingNumber: '021000021',
        bankName: 'Citibank'
      },
      taxInfo: {
        ssn: '***-**-3456',
        taxId: 'TX004',
        filingStatus: 'single',
        allowances: 1
      },
      address: {
        street: '321 Elm St',
        city: 'Palo Alto',
        state: 'CA',
        zipCode: '94301'
      }
    },
    {
      employeeId: 'EMP005',
      firstName: 'David',
      lastName: 'Brown',
      email: 'david.brown@company.com',
      phone: '+1-555-0105',
      department: 'Engineering',
      position: 'Frontend Developer',
      hireDate: new Date('2022-09-12'),
      salary: 28.50, // Hourly rate
      payType: 'hourly',
      status: 'active',
      bankAccount: {
        accountNumber: '****7890',
        routingNumber: '021000021',
        bankName: 'Chase Bank'
      },
      taxInfo: {
        ssn: '***-**-7890',
        taxId: 'TX005',
        filingStatus: 'single',
        allowances: 1
      },
      address: {
        street: '654 Maple Ave',
        city: 'Mountain View',
        state: 'CA',
        zipCode: '94041'
      }
    },
    {
      employeeId: 'EMP006',
      firstName: 'Lisa',
      lastName: 'Garcia',
      email: 'lisa.garcia@company.com',
      phone: '+1-555-0106',
      department: 'Sales',
      position: 'Sales Representative',
      hireDate: new Date('2021-11-05'),
      salary: 52000,
      payType: 'commission',
      status: 'active',
      bankAccount: {
        accountNumber: '****2468',
        routingNumber: '021000021',
        bankName: 'Bank of America'
      },
      taxInfo: {
        ssn: '***-**-2468',
        taxId: 'TX006',
        filingStatus: 'married',
        allowances: 2
      },
      address: {
        street: '987 Cedar Blvd',
        city: 'Sunnyvale',
        state: 'CA',
        zipCode: '94086'
      }
    },
    {
      employeeId: 'EMP007',
      firstName: 'Robert',
      lastName: 'Taylor',
      email: 'robert.taylor@company.com',
      phone: '+1-555-0107',
      department: 'Engineering',
      position: 'DevOps Engineer',
      hireDate: new Date('2020-04-18'),
      salary: 88000,
      payType: 'salary',
      status: 'active',
      bankAccount: {
        accountNumber: '****1357',
        routingNumber: '021000021',
        bankName: 'Wells Fargo'
      },
      taxInfo: {
        ssn: '***-**-1357',
        taxId: 'TX007',
        filingStatus: 'married',
        allowances: 4
      },
      address: {
        street: '147 Birch Lane',
        city: 'San Mateo',
        state: 'CA',
        zipCode: '94402'
      }
    }
  ];

  await Employee.deleteMany({});
  await Employee.insertMany(employees);
  console.log('✅ Employees seeded successfully');
};

const seedPayrolls = async () => {
  console.log('🔄 Seeding Payroll Records...');
  
  const currentDate = new Date();
  const lastMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  const thisMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  
  const payrolls = [
    // John Doe - Salary Employee
    {
      employeeId: 'EMP001',
      payPeriod: {
        startDate: new Date(2024, 8, 1), // September 1, 2024
        endDate: new Date(2024, 8, 15)   // September 15, 2024
      },
      hoursWorked: 80,
      overtimeHours: 0,
      grossPay: 3653.85, // $95k/26 pay periods
      deductions: {
        federalTax: 438.46,
        stateTax: 182.69,
        socialSecurity: 226.54,
        medicare: 52.98,
        healthInsurance: 150.00,
        retirement401k: 365.38,
        other: 0
      },
      bonuses: 0,
      netPay: 2237.80,
      payrollStatus: 'paid',
      processedDate: new Date(2024, 8, 14),
      paidDate: new Date(2024, 8, 15)
    },
    // Jane Smith - HR Manager
    {
      employeeId: 'EMP002',
      payPeriod: {
        startDate: new Date(2024, 8, 1),
        endDate: new Date(2024, 8, 15)
      },
      hoursWorked: 80,
      overtimeHours: 0,
      grossPay: 2884.62, // $75k/26 pay periods
      deductions: {
        federalTax: 346.15,
        stateTax: 144.23,
        socialSecurity: 178.85,
        medicare: 41.83,
        healthInsurance: 125.00,
        retirement401k: 288.46,
        other: 0
      },
      bonuses: 0,
      netPay: 1760.10,
      payrollStatus: 'paid',
      processedDate: new Date(2024, 8, 14),
      paidDate: new Date(2024, 8, 15)
    },
    // Michael Johnson - Finance
    {
      employeeId: 'EMP003',
      payPeriod: {
        startDate: new Date(2024, 8, 1),
        endDate: new Date(2024, 8, 15)
      },
      hoursWorked: 80,
      overtimeHours: 0,
      grossPay: 2615.38, // $68k/26 pay periods
      deductions: {
        federalTax: 313.85,
        stateTax: 130.77,
        socialSecurity: 162.15,
        medicare: 37.92,
        healthInsurance: 200.00, // Family plan
        retirement401k: 261.54,
        other: 0
      },
      bonuses: 0,
      netPay: 1509.15,
      payrollStatus: 'paid',
      processedDate: new Date(2024, 8, 14),
      paidDate: new Date(2024, 8, 15)
    },
    // David Brown - Hourly Employee with Overtime
    {
      employeeId: 'EMP005',
      payPeriod: {
        startDate: new Date(2024, 8, 1),
        endDate: new Date(2024, 8, 15)
      },
      hoursWorked: 88, // 8 hours overtime
      overtimeHours: 8,
      grossPay: 2622.00, // 80 * $28.50 + 8 * $42.75
      deductions: {
        federalTax: 314.64,
        stateTax: 131.10,
        socialSecurity: 162.56,
        medicare: 38.02,
        healthInsurance: 150.00,
        retirement401k: 0, // Not enrolled
        other: 0
      },
      bonuses: 0,
      netPay: 1825.68,
      payrollStatus: 'processed',
      processedDate: new Date(2024, 8, 14),
      paidDate: null
    },
    // Current month payrolls (in progress)
    {
      employeeId: 'EMP001',
      payPeriod: {
        startDate: new Date(2024, 8, 16),
        endDate: new Date(2024, 8, 30)
      },
      hoursWorked: 80,
      overtimeHours: 0,
      grossPay: 3653.85,
      deductions: {
        federalTax: 438.46,
        stateTax: 182.69,
        socialSecurity: 226.54,
        medicare: 52.98,
        healthInsurance: 150.00,
        retirement401k: 365.38,
        other: 0
      },
      bonuses: 500.00, // Performance bonus
      netPay: 2737.80,
      payrollStatus: 'draft',
      processedDate: null,
      paidDate: null
    }
  ];

  await Payroll.deleteMany({});
  await Payroll.insertMany(payrolls);
  console.log('✅ Payroll records seeded successfully');
};

const seedAttendance = async () => {
  console.log('🔄 Seeding Attendance Records...');
  
  const attendanceRecords = [];
  const employees = ['EMP001', 'EMP002', 'EMP003', 'EMP004', 'EMP005', 'EMP006', 'EMP007'];
  
  // Generate attendance for last 30 days
  for (let i = 0; i < 30; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    
    // Skip weekends
    if (date.getDay() === 0 || date.getDay() === 6) continue;
    
    employees.forEach((employeeId, index) => {
      // Simulate some variation in attendance
      const isPresent = Math.random() > 0.05; // 95% attendance rate
      const isLate = Math.random() > 0.9; // 10% late rate
      
      if (isPresent) {
        const clockInHour = isLate ? 9 + Math.floor(Math.random() * 2) : 9; // 9 AM or late
        const clockInMinute = Math.floor(Math.random() * 60);
        const clockIn = new Date(date);
        clockIn.setHours(clockInHour, clockInMinute, 0, 0);
        
        const workHours = 8 + Math.random() * 2; // 8-10 hours
        const clockOut = new Date(clockIn);
        clockOut.setHours(clockOut.getHours() + Math.floor(workHours), clockOut.getMinutes() + (workHours % 1) * 60);
        
        attendanceRecords.push({
          employeeId,
          date: new Date(date),
          clockIn,
          clockOut,
          hoursWorked: workHours,
          status: isLate ? 'late' : 'present',
          notes: isLate ? 'Arrived late due to traffic' : ''
        });
      } else {
        attendanceRecords.push({
          employeeId,
          date: new Date(date),
          clockIn: null,
          clockOut: null,
          hoursWorked: 0,
          status: 'absent',
          notes: 'Sick leave'
        });
      }
    });
  }

  await Attendance.deleteMany({});
  await Attendance.insertMany(attendanceRecords);
  console.log('✅ Attendance records seeded successfully');
};

const seedLeaves = async () => {
  console.log('🔄 Seeding Leave Records...');
  
  const leaves = [
    {
      employeeId: 'EMP001',
      leaveType: 'vacation',
      startDate: new Date('2024-10-15'),
      endDate: new Date('2024-10-19'),
      days: 5,
      reason: 'Family vacation to Hawaii',
      status: 'approved',
      approvedBy: 'Jane Smith',
      approvalDate: new Date('2024-09-20')
    },
    {
      employeeId: 'EMP002',
      leaveType: 'sick',
      startDate: new Date('2024-09-25'),
      endDate: new Date('2024-09-27'),
      days: 3,
      reason: 'Flu symptoms and recovery',
      status: 'approved',
      approvedBy: 'Admin',
      approvalDate: new Date('2024-09-24')
    },
    {
      employeeId: 'EMP003',
      leaveType: 'personal',
      startDate: new Date('2024-10-05'),
      endDate: new Date('2024-10-05'),
      days: 1,
      reason: 'Personal appointment',
      status: 'pending',
      approvedBy: null,
      approvalDate: null
    },
    {
      employeeId: 'EMP004',
      leaveType: 'vacation',
      startDate: new Date('2024-11-01'),
      endDate: new Date('2024-11-08'),
      days: 6, // 6 working days (excludes weekend)
      reason: 'Wedding anniversary celebration',
      status: 'pending',
      approvedBy: null,
      approvalDate: null
    },
    {
      employeeId: 'EMP005',
      leaveType: 'sick',
      startDate: new Date('2024-09-18'),
      endDate: new Date('2024-09-18'),
      days: 1,
      reason: 'Doctor appointment',
      status: 'approved',
      approvedBy: 'Jane Smith',
      approvalDate: new Date('2024-09-17')
    },
    {
      employeeId: 'EMP006',
      leaveType: 'maternity',
      startDate: new Date('2024-12-01'),
      endDate: new Date('2025-02-28'),
      days: 60,
      reason: 'Maternity leave for childbirth',
      status: 'approved',
      approvedBy: 'Jane Smith',
      approvalDate: new Date('2024-09-15')
    },
    {
      employeeId: 'EMP007',
      leaveType: 'emergency',
      startDate: new Date('2024-09-22'),
      endDate: new Date('2024-09-23'),
      days: 2,
      reason: 'Family emergency',
      status: 'approved',
      approvedBy: 'Jane Smith',
      approvalDate: new Date('2024-09-22')
    }
  ];

  await Leave.deleteMany({});
  await Leave.insertMany(leaves);
  console.log('✅ Leave records seeded successfully');
};

const seedDatabase = async () => {
  try {
    console.log('🚀 Starting database seeding...');
    
    await connectDB();
    
    // Clear existing data and seed new data
    console.log('🗑️  Clearing existing data...');
    
    await seedUsers();
    await seedEmployees();
    await seedPayrolls();
    await seedAttendance();
    await seedLeaves();
    
    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📋 Seed Data Summary:');
    console.log('   • Users: 4 (admin, hr, manager, employee)');
    console.log('   • Employees: 7 across different departments');
    console.log('   • Payroll Records: 5 with various statuses');
    console.log('   • Attendance: 30 days of records for all employees');
    console.log('   • Leave Requests: 7 with different types and statuses');
    
    console.log('\n🔑 Login Credentials:');
    console.log('   Admin: admin@demo.com / password');
    console.log('   HR: hr@demo.com / password');
    console.log('   Employee: john.doe@demo.com / password');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

// Run the seeding
if (require.main === module) {
  seedDatabase();
}

module.exports = {
  seedDatabase,
  seedUsers,
  seedEmployees,
  seedPayrolls,
  seedAttendance,
  seedLeaves
};