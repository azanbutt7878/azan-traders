import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, Package } from 'lucide-react';
import type { AppRoute, CustomerProfile, Order } from '../types.ts';
import { api } from '../lib/api.ts';
import { formatPkr, formatShortDate } from '../lib/format.ts';

interface AccountPageProps {
  customer: CustomerProfile | null;
  customerToken: string | null;
  onAuthSuccess: (token: string, customer: CustomerProfile) => void;
  onSignOut: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function AccountPage({
  customer,
  customerToken,
  onAuthSuccess,
  onSignOut,
  onNavigate,
}: AccountPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (!customerToken) {
      setOrders([]);
      return;
    }
    setLoadingOrders(true);
    api
      .getMe(customerToken)
      .then((res) => setOrders(res.orders))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, [customerToken]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await api.registerCustomer({ name: name.trim(), email: email.trim(), phone: phone.trim(), password });
        onAuthSuccess(res.token, res.customer);
      } else {
        const res = await api.loginCustomer(email.trim(), password);
        onAuthSuccess(res.token, res.customer);
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (customer) {
    return (
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="pb-6 border-b border-[#C7D0CF]/70 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#52605C]">Customer Account</p>
            <h1 className="mt-2 font-display text-3xl text-[#172D29]">Welcome, {customer.name}</h1>
            <p className="mt-1 text-sm text-[#52605C]">{customer.email} {customer.phone ? `· ${customer.phone}` : ''}</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="h-10 px-4 border border-[#172D29]/30 text-[#172D29] text-xs font-semibold tracking-[0.05em] uppercase hover:border-[#172D29] inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <section className="bg-white border border-[#C7D0CF]/70 p-6 sm:p-8">
          <h2 className="font-display text-xl text-[#172D29] flex items-center gap-2 mb-5">
            <Package className="w-5 h-5 text-[#263C4A]" />
            <span>Order History</span>
          </h2>
          {loadingOrders ? (
            <p className="text-sm text-[#52605C]">Loading orders...</p>
          ) : orders.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#52605C]">You haven&apos;t placed any orders under this account yet.</p>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'shop' })}
                className="mt-5 h-10 px-6 bg-[#172D29] text-white text-xs font-semibold uppercase tracking-[0.06em] cursor-pointer"
              >
                Shop Collection
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#C7D0CF] text-[11px] uppercase tracking-[0.06em] text-[#52605C]">
                  <tr>
                    <th className="py-3 pr-4">Order #</th>
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Payment</th>
                    <th className="py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE8DF]">
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-3.5 pr-4 font-semibold tabular-nums">
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'track-order', orderNumber: order.orderNumber })}
                          className="text-[#172D29] underline hover:text-[#263C4A] cursor-pointer"
                        >
                          {order.orderNumber}
                        </button>
                      </td>
                      <td className="py-3.5 pr-4 text-[#52605C]">{formatShortDate(order.createdAt)}</td>
                      <td className="py-3.5 pr-4 text-[#172D29] font-medium">{order.orderStatus}</td>
                      <td className="py-3.5 pr-4 text-[#52605C]">{order.paymentStatus}</td>
                      <td className="py-3.5 text-right font-semibold tabular-nums">{formatPkr(order.totalPkr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#C7D0CF]/70 p-8 space-y-6">
        <div className="text-center">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[#52605C]">Azan Traders</p>
          <h1 className="mt-2 font-display text-3xl text-[#172D29]">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </h1>
          <p className="mt-2 text-xs text-[#52605C]">
            Save wishlists across sessions and view your order history. Guest checkout is always available.
          </p>
        </div>

        <div className="grid grid-cols-2 border border-[#C7D0CF]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`h-10 text-xs font-semibold uppercase tracking-[0.06em] cursor-pointer ${
              mode === 'login' ? 'bg-[#172D29] text-white' : 'bg-white text-[#52605C]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`h-10 text-xs font-semibold uppercase tracking-[0.06em] cursor-pointer ${
              mode === 'register' ? 'bg-[#172D29] text-white' : 'bg-white text-[#52605C]'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#172D29] mb-1" htmlFor="acc-name">
                  Full Name
                </label>
                <input
                  id="acc-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 px-3 border border-[#C7D0CF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#172D29] mb-1" htmlFor="acc-phone">
                  Phone Number
                </label>
                <input
                  id="acc-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="w-full h-11 px-3 border border-[#C7D0CF] text-sm"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-[#172D29] mb-1" htmlFor="acc-email">
              Email Address
            </label>
            <input
              id="acc-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3 border border-[#C7D0CF] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#172D29] mb-1" htmlFor="acc-password">
              Password {mode === 'register' && '(minimum 8 characters)'}
            </label>
            <input
              id="acc-password"
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3 border border-[#C7D0CF] text-sm"
            />
          </div>

          {error && (
            <div role="alert" className="p-3 bg-[#7A2E2E]/10 border border-[#7A2E2E]/30 text-xs text-[#7A2E2E]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 bg-[#172D29] text-white text-xs font-semibold uppercase tracking-[0.08em] hover:bg-[#263C4A] cursor-pointer"
          >
            {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
