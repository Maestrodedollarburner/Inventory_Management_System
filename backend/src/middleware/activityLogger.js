import ActivityLog from '../models/ActivityLog.js';

export const logActivity = async ({ user, action, entity, entityId, details = {}, req }) => {
  try {
    await ActivityLog.create({
      user: user?._id || user,
      action,
      entity,
      entityId,
      details,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      userAgent: req?.headers?.['user-agent'] || '',
    });
  } catch (error) {
    console.error('Activity log error:', error.message);
  }
};

export const activityLogger = (action, entity) => async (req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode < 400) {
      logActivity({
        user: req.user,
        action,
        entity,
        entityId: body?.data?._id || req.params.id,
        details: { method: req.method, path: req.originalUrl },
        req,
      });
    }
    return originalJson(body);
  };
  next();
};
