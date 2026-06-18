import crypto from 'crypto';
import bcrypt from 'bcryptjs';

export const hashPassword = async (password) => bcrypt.hash(password, 12);

export const comparePassword = async (password, hash) => bcrypt.compare(password, hash);

export const generateToken = () => crypto.randomBytes(32).toString('hex');

export const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

export const paginate = (query, { page = 1, limit = 10, sort = '-createdAt' }) => {
  const skip = (Number(page) - 1) * Number(limit);
  return query.skip(skip).limit(Number(limit)).sort(sort);
};

export const paginationMeta = (total, page, limit) => ({
  total,
  page: Number(page),
  limit: Number(limit),
  pages: Math.ceil(total / Number(limit)) || 1,
});

export const buildSearchFilter = (search, fields) => {
  if (!search) return {};
  return {
    $or: fields.map((field) => ({
      [field]: { $regex: search, $options: 'i' },
    })),
  };
};
