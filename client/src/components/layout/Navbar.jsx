import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export default function Navbar({ onNewChat, showNewChat }) {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const isAgent = ['support', 'admin'].includes(user?.role);

  return (
    <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between flex-shrink-0">
      {/* Brand */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
        </div>
        <span className="font-bold text-gray-900 text-sm">ShopAssist AI</span>
      </div>

      {/* Nav links and actions */}
      <div className="flex items-center gap-3">
        {showNewChat && (
          <button
            onClick={onNewChat}
            className="text-xs text-brand-600 hover:text-brand-700 font-medium border border-brand-200 hover:border-brand-400 rounded-lg px-3 py-1.5 transition-colors"
          >
            New Chat
          </button>
        )}

        {isAgent && location.pathname !== '/dashboard' && (
          <Link
            to="/dashboard"
            className="text-xs text-gray-600 hover:text-gray-900 font-medium border border-gray-200 hover:border-gray-400 rounded-lg px-3 py-1.5 transition-colors"
          >
            Dashboard
          </Link>
        )}

        {isAgent && location.pathname === '/dashboard' && (
          <Link
            to="/chat"
            className="text-xs text-gray-600 hover:text-gray-900 font-medium border border-gray-200 rounded-lg px-3 py-1.5 transition-colors"
          >
            Chat
          </Link>
        )}

        {/* User menu */}
        {user && (
          <div className="flex items-center gap-2">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium text-gray-800">{user.name}</p>
              <p className="text-[11px] text-gray-400 capitalize">{user.role}</p>
            </div>
            <button
              onClick={logout}
              className="text-xs text-gray-500 hover:text-red-600 transition-colors"
              title="Sign out"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
