import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { 
  Users, 
  UserRound, 
  BedDouble, 
  ClipboardList,
  AlertTriangle,
  Calendar,
  CheckCircle
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';

export const Dashboard = () => {
  const { profile } = useAuth();
  const [stats, setStats] = useState({
    activePatients: 0,
    staffCount: 0,
    totalBeds: 0,
    pendingDischarges: 0
  });
  const [alerts, setAlerts] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);

      // 1. Fetch KPIs in parallel
      const [
        { count: activePatientsCount, error: errActivePatients },
        { count: staffCount, error: errStaff },
        { count: bedsCount, error: errBeds },
        { count: pendingDischargesCount, error: errPendingDischarges },
        { data: alertsData, error: errAlerts },
        { data: appointmentsData, error: errAppointments }
      ] = await Promise.all([
        supabase.from('admissions').select('*', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).in('role', ['doctor', 'nurse']),
        supabase.from('beds').select('*', { count: 'exact', head: true }),
        supabase.from('pending_discharge_requests').select('*', { count: 'exact', head: true }),
        supabase.from('emergency_alerts')
          .select(`*, patient:profiles!patient_id(full_name)`)
          .order('alert_time', { ascending: false }),
        supabase.from('appointments')
          .select(`*, patient:profiles!patient_id(full_name), doctor:profiles!doctor_id(full_name)`)
          .order('appointment_time', { ascending: true })
      ]);

      console.log('Dashboard Data Fetch Results:', {
        activePatients: { count: activePatientsCount, error: errActivePatients },
        staff: { count: staffCount, error: errStaff },
        beds: { count: bedsCount, error: errBeds },
        pendingDischarges: { count: pendingDischargesCount, error: errPendingDischarges },
        alerts: { data: alertsData, error: errAlerts },
        appointments: { data: appointmentsData, error: errAppointments }
      });

      setStats({
        activePatients: activePatientsCount || 0,
        staffCount: staffCount || 0,
        totalBeds: bedsCount || 0,
        pendingDischarges: pendingDischargesCount || 0
      });

      // Filter alerts on the client side: ONLY active or resolved alerts (no date verification)
      const activeOrResolvedAlerts = (alertsData || []).filter(alert => alert.status === 'active' || alert.status === 'resolved');
      setAlerts(activeOrResolvedAlerts);

      // Filter appointments on the client side: strictly scheduled status
      const upcomingApps = (appointmentsData || []).filter(app => app.status === 'scheduled');
      setAppointments(upcomingApps);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResolveAlert = async (alertId) => {
    try {
      const { error } = await supabase
        .from('emergency_alerts')
        .update({ 
          status: 'resolved', 
          resolved_by: profile.id, 
          resolved_time: new Date().toISOString() 
        })
        .eq('id', alertId);

      if (error) throw error;
      
      toast.success('Alert resolved successfully');
      fetchDashboardData(); // Refetch
    } catch (error) {
      toast.error('Failed to resolve alert');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const statCards = [
    { name: 'Active Patients', value: stats.activePatients, icon: UserRound, color: 'text-blue-600', bgColor: 'bg-blue-100' },
    { name: 'Total Medical Staff', value: stats.staffCount, icon: Users, color: 'text-indigo-600', bgColor: 'bg-indigo-100' },
    { name: 'Total Beds', value: stats.totalBeds, icon: BedDouble, color: 'text-emerald-600', bgColor: 'bg-emerald-100' },
    { name: 'Pending Discharges', value: stats.pendingDischarges, icon: ClipboardList, color: 'text-amber-600', bgColor: 'bg-amber-100' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight">
          Dashboard Overview
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((item) => (
          <div key={item.name} className="relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
            <dt>
              <div className={`absolute rounded-xl p-3 ${item.bgColor}`}>
                <item.icon className={`h-6 w-6 ${item.color}`} aria-hidden="true" />
              </div>
              <p className="ml-16 truncate text-sm font-medium text-gray-500">{item.name}</p>
            </dt>
            <dd className="ml-16 flex items-baseline pb-1 sm:pb-2">
              <p className="text-2xl font-semibold text-gray-900">{item.value}</p>
            </dd>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Alerts Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Recent Emergency Alerts
            </h3>
          </div>
          <div className="p-5 space-y-3 flex-1 overflow-y-auto max-h-[400px]">
            {alerts.length === 0 ? (
              <div className="text-center text-sm text-gray-500 py-6">No active emergency alerts.</div>
            ) : (
              alerts.map((alert) => {
                const isActive = alert.status === 'active';
                return (
                  <div
                    key={alert.id}
                    className={`flex items-start justify-between p-4 rounded-xl transition-all duration-150 ${
                      isActive
                        ? 'border border-red-500/30 bg-red-50/40 shadow-sm shadow-red-50'
                        : 'border border-gray-100 bg-gray-50/30'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {isActive && (
                        <span className="relative flex h-2.5 w-2.5 mt-1">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-600"></span>
                        </span>
                      )}
                      <div>
                        <p className={`text-sm text-gray-900 ${isActive ? 'font-bold' : 'font-medium'}`}>
                          Patient: {alert.patient?.full_name || 'Patient Alert'}
                        </p>
                        <p className="text-xs text-gray-600 mt-1 font-semibold">
                          {alert.message || alert.alert_type || 'Emergency Alert'}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-1">
                          {alert.alert_time ? format(new Date(alert.alert_time), 'MMM d, h:mm a') : 'Unknown Time'} • {isActive ? 'ACTIVE EMERGENCY' : 'RESOLVED'}
                        </p>
                      </div>
                    </div>
                    {isActive && (
                      <button
                        onClick={() => handleResolveAlert(alert.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-100 hover:bg-red-200 rounded-lg transition-colors border border-red-200 flex-shrink-0 ml-4"
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        Resolve
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Appointments Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary-500" />
              Upcoming Appointments
            </h3>
          </div>
          <div className="p-5 space-y-4 flex-1 overflow-y-auto max-h-[400px]">
            {appointments.length === 0 ? (
              <div className="text-center text-sm text-gray-500 py-8">No upcoming appointments.</div>
            ) : (
              appointments.map((apt) => {
                const appDate = new Date(apt.appointment_time || apt.appointment_date);
                return (
                  <div key={apt.id} className="border border-slate-100 rounded-xl p-4 bg-white shadow-sm hover:shadow-md transition-shadow duration-150 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                          {format(appDate, 'MMM d, h:mm a')}
                        </span>
                        {apt.status && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                            {apt.status}
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-bold text-slate-800 truncate">
                        Patient: {apt.patient?.full_name || 'N/A'}
                      </div>
                      <div className="text-xs text-slate-600 font-medium">
                        Consulting Doctor: Dr. {apt.doctor?.full_name || 'Unassigned'}
                      </div>
                      {apt.notes && (
                        <div className="text-xs text-slate-500 italic mt-1 bg-slate-50 p-2 rounded-lg border border-slate-100">
                          Notes: {apt.notes}
                        </div>
                      )}
                    </div>
                    {apt.meeting_link && (
                      <div className="flex-shrink-0">
                        <a
                          href={apt.meeting_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center px-4 py-2 text-xs font-bold text-white bg-[#1E3A8A] hover:bg-[#1E3A8A]/90 rounded-lg shadow-sm transition-colors border border-blue-800"
                        >
                          Meeting Link
                        </a>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
