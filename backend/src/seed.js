import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Category from './models/Category.js';
import Supplier from './models/Supplier.js';
import InventoryItem from './models/InventoryItem.js';
import Task from './models/Task.js';
import Settings from './models/Settings.js';
import { hashPassword } from './utils/helpers.js';

dotenv.config();

const seed = async () => {
  await connectDB();

  console.log('Seeding database...');

  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Supplier.deleteMany({}),
    InventoryItem.deleteMany({}),
    Task.deleteMany({}),
    Settings.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@taskinventory.com',
    password: await hashPassword('Admin123!'),
    role: 'admin',
    department: 'Management',
    isEmailVerified: true,
  });

  const manager = await User.create({
    name: 'Sarah Manager',
    email: 'manager@taskinventory.com',
    password: await hashPassword('Manager123!'),
    role: 'manager',
    department: 'Operations',
    isEmailVerified: true,
    manager: admin._id,
  });

  const staff1 = await User.create({
    name: 'John Staff',
    email: 'staff@taskinventory.com',
    password: await hashPassword('Staff123!'),
    role: 'staff',
    department: 'Operations',
    isEmailVerified: true,
    manager: manager._id,
  });

  const staff2 = await User.create({
    name: 'Emily Worker',
    email: 'emily@taskinventory.com',
    password: await hashPassword('Staff123!'),
    role: 'staff',
    department: 'Warehouse',
    isEmailVerified: true,
    manager: manager._id,
  });

  const categories = await Category.insertMany([
    { name: 'Electronics', description: 'Electronic devices and components', color: '#3b82f6' },
    { name: 'Office Supplies', description: 'General office materials', color: '#8b5cf6' },
    { name: 'Furniture', description: 'Office furniture', color: '#f59e0b' },
    { name: 'Hardware', description: 'Tools and hardware', color: '#10b981' },
  ]);

  const suppliers = await Supplier.insertMany([
    { name: 'TechSupply Co.', contactPerson: 'Mike Johnson', email: 'mike@techsupply.com', phone: '+1-555-0101' },
    { name: 'OfficeMart', contactPerson: 'Lisa Chen', email: 'lisa@officemart.com', phone: '+1-555-0102' },
    { name: 'FurniPro', contactPerson: 'David Lee', email: 'david@furnipro.com', phone: '+1-555-0103' },
  ]);

  await InventoryItem.insertMany([
    {
      name: 'Wireless Mouse',
      sku: 'ELEC-001',
      barcode: '1234567890123',
      description: 'Ergonomic wireless mouse',
      category: categories[0]._id,
      supplier: suppliers[0]._id,
      quantity: 45,
      unitPrice: 29.99,
      lowStockThreshold: 10,
      location: 'A-1-01',
    },
    {
      name: 'USB-C Hub',
      sku: 'ELEC-002',
      barcode: '1234567890124',
      description: '7-in-1 USB-C hub',
      category: categories[0]._id,
      supplier: suppliers[0]._id,
      quantity: 8,
      unitPrice: 49.99,
      lowStockThreshold: 15,
      location: 'A-1-02',
    },
    {
      name: 'A4 Paper Ream',
      sku: 'OFF-001',
      barcode: '2234567890123',
      description: '500 sheets A4 paper',
      category: categories[1]._id,
      supplier: suppliers[1]._id,
      quantity: 120,
      unitPrice: 5.99,
      lowStockThreshold: 20,
      location: 'B-2-01',
    },
    {
      name: 'Office Chair',
      sku: 'FUR-001',
      barcode: '3234567890123',
      description: 'Ergonomic office chair',
      category: categories[2]._id,
      supplier: suppliers[2]._id,
      quantity: 5,
      unitPrice: 299.99,
      lowStockThreshold: 3,
      location: 'C-1-01',
    },
    {
      name: 'Screwdriver Set',
      sku: 'HW-001',
      barcode: '4234567890123',
      description: '20-piece screwdriver set',
      category: categories[3]._id,
      supplier: suppliers[1]._id,
      quantity: 3,
      unitPrice: 24.99,
      lowStockThreshold: 5,
      location: 'D-1-01',
    },
  ]);

  const deadline = new Date();
  deadline.setDate(deadline.getDate() + 7);

  const pastDeadline = new Date();
  pastDeadline.setDate(pastDeadline.getDate() - 2);

  await Task.insertMany([
    {
      title: 'Setup new employee workstations',
      description: 'Configure laptops and software for new hires',
      status: 'in_progress',
      priority: 'high',
      progress: 60,
      deadline,
      assignedTo: staff1._id,
      assignedBy: manager._id,
      project: 'Onboarding',
      tags: ['IT', 'Setup'],
    },
    {
      title: 'Inventory audit Q2',
      description: 'Complete quarterly inventory count and reconciliation',
      status: 'pending',
      priority: 'medium',
      progress: 0,
      deadline,
      assignedTo: staff2._id,
      assignedBy: manager._id,
      project: 'Inventory',
      tags: ['Audit', 'Quarterly'],
    },
    {
      title: 'Order low stock items',
      description: 'Place purchase orders for items below threshold',
      status: 'overdue',
      priority: 'urgent',
      progress: 20,
      deadline: pastDeadline,
      assignedTo: staff2._id,
      assignedBy: manager._id,
      project: 'Procurement',
      tags: ['Urgent', 'Stock'],
    },
    {
      title: 'Update security policies',
      description: 'Review and update company security documentation',
      status: 'completed',
      priority: 'low',
      progress: 100,
      deadline: new Date(),
      assignedTo: staff1._id,
      assignedBy: admin._id,
      project: 'Compliance',
      completedAt: new Date(),
      tags: ['Security', 'Docs'],
    },
    {
      title: 'Deploy dashboard updates',
      description: 'Roll out latest dashboard features to production',
      status: 'pending',
      priority: 'high',
      progress: 0,
      deadline,
      assignedTo: staff1._id,
      assignedBy: admin._id,
      project: 'Development',
      tags: ['Deploy', 'Frontend'],
    },
  ]);

  await Settings.insertMany([
    { key: 'companyName', value: 'TaskInventory Pro' },
    { key: 'companyEmail', value: 'admin@taskinventory.com' },
    { key: 'lowStockAlertEnabled', value: true },
    { key: 'emailNotificationsEnabled', value: true },
  ]);

  console.log('\n✅ Seed completed!\n');
  console.log('Demo Accounts:');
  console.log('  Admin:   admin@taskinventory.com / Admin123!');
  console.log('  Manager: manager@taskinventory.com / Manager123!');
  console.log('  Staff:   staff@taskinventory.com / Staff123!');
  console.log('');

  process.exit(0);
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
