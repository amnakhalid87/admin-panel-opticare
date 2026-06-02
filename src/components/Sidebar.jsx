import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  LayoutDashboard, 
  Users, 
  CalendarClock, 
  UserRound, 
  FileText, 
  LogOut,
  Menu,
  X,
  ClipboardList,
  BedDouble
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Staff', href: '/staff', icon: Users },
  { name: 'Duty Shifts', href: '/duty-shifts', icon: CalendarClock },
  { name: 'Patients', href: '/patients', icon: UserRound },
  { name: 'Medical Records', href: '/medical-records', icon: FileText },
  { name: 'Discharge Requests', href: '/discharge-requests', icon: ClipboardList },
  { name: 'Beds', href: '/beds', icon: BedDouble },
];

export const Sidebar = ({ isOpen, setIsOpen }) => {
  const { logout } = useAuth();

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-gray-900/80 lg:hidden backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar component */}
      <div className={twMerge(
        clsx(
          "fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 flex flex-col",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )
      )}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200">
          <span className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">VH</span>
            </div>
            Admin Panel
          </span>
          <button className="lg:hidden" onClick={() => setIsOpen(false)}>
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) => clsx(
                "flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors group",
                isActive 
                  ? "bg-primary-50 text-primary-600" 
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              {({ isActive }) => (
                <>
                  <item.icon 
                    className={clsx(
                      "flex-shrink-0 w-5 h-5 mr-3 transition-colors group-hover:scale-110 duration-200",
                      isActive ? "text-primary-600" : "text-gray-400 group-hover:text-gray-500"
                    )} 
                    aria-hidden="true" 
                  />
                  {item.name}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-200">
          <button
            onClick={logout}
            className="flex items-center w-full px-3 py-2 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50 transition-colors group"
          >
            <LogOut className="flex-shrink-0 w-5 h-5 mr-3 text-red-500 group-hover:scale-110 duration-200 transition-transform" />
            Sign Out
          </button>
        </div>
      </div>
    </>
  );
};
