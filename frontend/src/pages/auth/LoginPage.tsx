import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Boxes,
  Eye,
  EyeOff,
  CheckSquare,
  Package,
  BarChart3,
  Shield,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../services/api';
import { Button } from '../../components/ui/Button';

const DEMO_ACCOUNTS = [
  {
    role: 'Admin',
    email: 'admin@taskinventory.com',
    password: 'Admin123!',
    color: 'from-violet-500 to-purple-600',
    desc: 'Full system access',
  },
  {
    role: 'Manager',
    email: 'manager@taskinventory.com',
    password: 'Manager123!',
    color: 'from-blue-500 to-cyan-500',
    desc: 'Team & inventory management',
  },
  {
    role: 'Staff',
    email: 'staff@taskinventory.com',
    password: 'Staff123!',
    color: 'from-emerald-500 to-teal-500',
    desc: 'Tasks & inventory view',
  },
];

const FEATURES = [
  { icon: CheckSquare, label: 'Task Management', desc: 'Assign, track & complete' },
  { icon: Package, label: 'Inventory Control', desc: 'Stock levels & alerts' },
  { icon: BarChart3, label: 'Analytics', desc: 'Reports & insights' },
  { icon: Shield, label: 'Role-Based Access', desc: 'Secure permissions' },
];

export const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);
  const { login } = useAuth();
  const navigate = useNavigate();

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    await login(loginEmail, loginPassword);
    toast.success('Welcome back!');
    navigate('/dashboard');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await performLogin(email, password);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Invalid email or password'));
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (account: (typeof DEMO_ACCOUNTS)[0]) => {
    setDemoLoading(account.role);
    setEmail(account.email);
    setPassword(account.password);
    try {
      await performLogin(account.email, account.password);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Demo login failed'));
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-slate-950">
      {/* Background effects */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-blue-600/20 blur-[120px]" />
        <div className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-[100px]" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)`,
            backgroundSize: '64px 64px',
          }}
        />
      </div>

      {/* Left panel */}
      <div className="relative hidden w-[55%] flex-col justify-between p-12 lg:flex">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-500/25">
            <Boxes size={22} className="text-white" />
          </div>
          <div>
            <span className="text-xl font-bold text-white">TaskInventory</span>
            <span className="ml-1.5 rounded-md bg-violet-500/20 px-2 py-0.5 text-xs font-semibold text-violet-300">
              PRO
            </span>
          </div>
        </motion.div>

        <div className="space-y-8">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <h1 className="text-5xl font-bold leading-tight tracking-tight text-white">
              Run your business
              <br />
              <span className="bg-gradient-to-r from-violet-400 via-blue-400 to-cyan-400 bg-clip-text text-transparent">
                smarter, not harder
              </span>
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-slate-400">
              The all-in-one platform for task management, inventory tracking, and team productivity.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="grid grid-cols-2 gap-4"
          >
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.label}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.1 }}
                className="group rounded-2xl border border-white/5 bg-white/5 p-4 backdrop-blur-sm transition-colors hover:border-white/10 hover:bg-white/8"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 text-violet-400 transition-transform group-hover:scale-110">
                  <f.icon size={20} />
                </div>
                <p className="font-semibold text-white">{f.label}</p>
                <p className="mt-0.5 text-sm text-slate-500">{f.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>

        <p className="text-sm text-slate-600">© 2026 TaskInventory Pro</p>
      </div>

      {/* Right panel — login form */}
      <div className="relative flex w-full flex-col items-center justify-center px-6 py-12 lg:w-[45%]">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-[420px]"
        >
          {/* Mobile logo */}
          <div className="mb-8 flex items-center justify-center gap-2 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600">
              <Boxes size={20} className="text-white" />
            </div>
            <span className="text-lg font-bold text-white">TaskInventory Pro</span>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-xl">
            <div className="mb-8 text-center lg:text-left">
              <h2 className="text-2xl font-bold text-white">Welcome back</h2>
              <p className="mt-2 text-sm text-slate-400">Sign in to your account to continue</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-slate-500 transition-all focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 pr-12 text-sm text-white placeholder:text-slate-500 transition-all focus:border-violet-500/50 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-violet-400 transition-colors hover:text-violet-300"
                >
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                loading={loading}
                className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 py-3 font-semibold shadow-lg shadow-violet-500/25 hover:from-violet-500 hover:to-indigo-500"
              >
                Sign in
                <ArrowRight size={18} />
              </Button>
            </form>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center">
                <span className="flex items-center gap-1.5 bg-transparent px-3 text-xs text-slate-500">
                  <Sparkles size={12} /> Quick demo access
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {DEMO_ACCOUNTS.map((account) => (
                <motion.button
                  key={account.role}
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  disabled={!!demoLoading}
                  onClick={() => handleDemoLogin(account)}
                  className="group flex w-full items-center gap-3 rounded-xl border border-white/8 bg-white/5 p-3.5 text-left transition-all hover:border-white/15 hover:bg-white/8 disabled:opacity-50"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${account.color} text-sm font-bold text-white shadow-lg`}
                  >
                    {account.role[0]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white">{account.role}</p>
                    <p className="truncate text-xs text-slate-500">{account.desc}</p>
                  </div>
                  {demoLoading === account.role ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-violet-400 border-t-transparent" />
                  ) : (
                    <ArrowRight
                      size={16}
                      className="shrink-0 text-slate-600 transition-transform group-hover:translate-x-0.5 group-hover:text-violet-400"
                    />
                  )}
                </motion.button>
              ))}
            </div>

            <p className="mt-6 text-center text-sm text-slate-500">
              Don't have an account?{' '}
              <Link to="/register" className="font-medium text-violet-400 hover:text-violet-300">
                Create one
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
