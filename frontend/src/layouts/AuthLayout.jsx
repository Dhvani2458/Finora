import { Outlet } from 'react-router-dom';
import { ShieldCheck, TrendingUp, Sparkles } from 'lucide-react';
import logoSvg from '../assets/logo.svg';

export const AuthLayout = () => (
  <div className="min-h-screen grid lg:grid-cols-2 bg-[#F4F6FB] dark:bg-navy-950">
    {/* Left Brand Showcase */}
    <div className="hidden lg:flex flex-col justify-between p-12 bg-navy-900 gradient-mesh relative overflow-hidden border-r border-white/[0.06]">
      <div className="absolute -top-32 -left-24 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="relative flex items-center gap-3">
        <img src={logoSvg} alt="Finora" className="w-11 h-11 rounded-2xl shadow-glow" />
        <div>
          <span className="text-2xl font-extrabold text-white tracking-tight">
            Fin<span className="text-violet-400">ora</span>
          </span>
          <p className="text-[11px] uppercase tracking-widest text-slate-400">Smart Finance Manager</p>
        </div>
      </div>

      <div className="relative space-y-6 max-w-md">
        <h2 className="text-4xl font-extrabold text-white leading-tight">
          Master your money with <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-emerald-400">crystal clarity.</span>
        </h2>
        <p className="text-slate-300 text-sm leading-relaxed">
          Track income and expenses in real time, stay ahead of budgets, automate recurring payments, and visualize your path to every savings goal.
        </p>

        <div className="grid gap-3 pt-2">
          {[
            { icon: TrendingUp, title: 'Live Financial Analytics', desc: 'Aggregated KPIs, trends & CSV/PDF exports' },
            { icon: ShieldCheck, title: 'Bank-Grade Privacy', desc: 'JWT auth, hashed passwords & isolated records' },
            { icon: Sparkles, title: 'Smart Alerts & Automation', desc: 'Budget warnings & duplicate-free recurring engine' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] backdrop-blur">
              <div className="w-10 h-10 rounded-xl bg-violet-500/20 text-violet-300 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">{title}</p>
                <p className="text-xs text-slate-400">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="relative text-xs text-slate-500">© {new Date().getFullYear()} Finora. Built for smarter personal finance.</p>
    </div>

    {/* Right Form Panel */}
    <div className="flex items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-md">
        <div className="flex lg:hidden items-center justify-center gap-3 mb-8">
          <img src={logoSvg} alt="Finora" className="w-10 h-10 rounded-xl shadow-glow" />
          <span className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Fin<span className="text-violet-500">ora</span>
          </span>
        </div>
        <Outlet />
      </div>
    </div>
  </div>
);
