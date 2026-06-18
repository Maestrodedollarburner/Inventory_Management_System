import Settings from '../models/Settings.js';

const DEFAULT_SETTINGS = {
  companyName: 'TaskInventory Pro',
  companyEmail: 'admin@taskinventory.com',
  timezone: 'UTC',
  dateFormat: 'YYYY-MM-DD',
  lowStockAlertEnabled: true,
  emailNotificationsEnabled: true,
  taskOverdueCheckInterval: 60,
  defaultLowStockThreshold: 10,
  theme: 'light',
};

export const getSettings = async (_req, res) => {
  try {
    const settings = await Settings.find();
    const config = { ...DEFAULT_SETTINGS };
    settings.forEach((s) => {
      config[s.key] = s.value;
    });
    res.json({ data: config });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateSettings = async (req, res) => {
  try {
    const updates = req.body;
    const results = [];

    for (const [key, value] of Object.entries(updates)) {
      const setting = await Settings.findOneAndUpdate(
        { key },
        { key, value, updatedBy: req.user._id },
        { upsert: true, new: true }
      );
      results.push(setting);
    }

    res.json({ data: results, message: 'Settings updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
