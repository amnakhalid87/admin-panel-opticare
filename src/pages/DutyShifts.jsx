import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Modal } from '../components/ui/Modal';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Plus, Pencil, Trash2, Calendar, Users, Clock } from 'lucide-react';

export const DutyShifts = () => {
  const [shifts, setShifts] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm();
  
  const editForm = useForm();
  const { 
    register: registerEdit, 
    handleSubmit: handleSubmitEdit, 
    reset: resetEdit, 
    watch: watchEdit, 
    setValue: setValueEdit, 
    formState: { errors: errorsEdit } 
  } = editForm;

  const selectedDay = watch('shift_day');
  const selectedDayEdit = watchEdit('shift_day');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [shiftsResponse, staffResponse] = await Promise.all([
        supabase.from('duty_shifts').select(`*, profiles(full_name, role)`).order('shift_day'),
        supabase.from('profiles').select('id, full_name, role').in('role', ['doctor', 'nurse']).eq('is_active', true)
      ]);

      if (shiftsResponse.error) throw shiftsResponse.error;
      if (staffResponse.error) throw staffResponse.error;

      setShifts(shiftsResponse.data);
      setStaffList(staffResponse.data);
    } catch (error) {
      toast.error('Failed to load duty shifts');
    } finally {
      setIsLoading(false);
    }
  };

  const onAddSubmit = async (data) => {
    try {
      const { error } = await supabase.from('duty_shifts').insert([{
        staff_id: data.staff_id,
        shift_day: data.shift_day,
        start_time: data.start_time,
        end_time: data.end_time,
        shift_type: data.shift_type
      }]);
      if (error) throw error;
      toast.success('Shift added successfully');
      setIsAddOpen(false);
      reset();
      fetchData();
    } catch (error) {
      toast.error('Failed to add shift');
    }
  };

  const onEditSubmit = async (data) => {
    try {
      const { error } = await supabase.from('duty_shifts').update({
        staff_id: data.staff_id,
        shift_day: data.shift_day,
        start_time: data.start_time,
        end_time: data.end_time,
        shift_type: data.shift_type
      }).eq('id', editItem.id);
      if (error) throw error;
      toast.success('Shift updated successfully');
      setEditItem(null);
      fetchData();
    } catch (error) {
      toast.error('Failed to update shift');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this shift?')) return;
    try {
      const { error } = await supabase.from('duty_shifts').delete().eq('id', id);
      if (error) throw error;
      toast.success('Shift deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete shift');
    }
  };

  const shiftsByStaffAndDay = {};
  
  staffList.forEach(staff => {
    shiftsByStaffAndDay[staff.id] = {};
    DAYS.forEach(day => {
      shiftsByStaffAndDay[staff.id][day] = [];
    });
  });

  shifts.forEach(shift => {
    if (shiftsByStaffAndDay[shift.staff_id]) {
      if (!shiftsByStaffAndDay[shift.staff_id][shift.shift_day]) {
        shiftsByStaffAndDay[shift.staff_id][shift.shift_day] = [];
      }
      shiftsByStaffAndDay[shift.staff_id][shift.shift_day].push(shift);
    }
  });

  const todayDayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()];
  const todayShifts = shifts.filter(s => s.shift_day === todayDayName);
  
  const totalOnDutyToday = new Set(todayShifts.map(s => s.staff_id)).size;
  const doctorsOnDutyToday = new Set(todayShifts.filter(s => s.profiles?.role === 'doctor').map(s => s.staff_id)).size;
  const nursesOnDutyToday = new Set(todayShifts.filter(s => s.profiles?.role === 'nurse').map(s => s.staff_id)).size;

  return (
    <div className="space-y-6">
      <div className="bg-white/70 backdrop-blur-md p-6 rounded-xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1E3A8A]">Duty Shifts</h2>
          <p className="mt-1 text-sm text-slate-500 font-medium">Enterprise Weekly Schedule Matrix & Timelines.</p>
        </div>
        <button 
          onClick={() => {
            reset();
            setIsAddOpen(true);
          }} 
          className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3A8A]/90 shadow-sm shadow-[#1E3A8A]/10 transition-colors shrink-0 self-start md:self-auto"
        >
          <Plus className="h-4 w-4" /> Add Shift
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-2xs font-bold text-slate-400 uppercase tracking-wider block">Staff on Duty Today</span>
            <span className="text-xl font-bold text-[#1E3A8A] mt-1 block">{totalOnDutyToday}</span>
          </div>
          <div className="p-2 rounded-lg bg-blue-50 text-[#1E3A8A]">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-2xs font-bold text-slate-400 uppercase tracking-wider block">Doctors on Duty Today</span>
            <span className="text-xl font-bold text-slate-800 mt-1 block">{doctorsOnDutyToday}</span>
          </div>
          <div className="p-2 rounded-lg bg-indigo-50 text-indigo-700">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-2xs font-bold text-slate-400 uppercase tracking-wider block">Nurses on Duty Today</span>
            <span className="text-xl font-bold text-slate-800 mt-1 block">{nursesOnDutyToday}</span>
          </div>
          <div className="p-2 rounded-lg bg-teal-50 text-teal-700">
            <Clock className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-100 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse border-spacing-0">
            <thead className="bg-slate-50/60 backdrop-blur-md">
              <tr>
                <th scope="col" className="px-4 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-r border-slate-100 bg-slate-50/20 min-w-[200px]">
                  Staff Member
                </th>
                {DAYS.map(day => {
                  const isToday = day === todayDayName;
                  return (
                    <th 
                      key={day} 
                      scope="col" 
                      className={`px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider border-b border-r last:border-r-0 border-slate-100 min-w-[140px] ${
                        isToday ? 'bg-blue-50/40 text-[#1E3A8A]' : 'text-slate-500'
                      }`}
                    >
                      {day}
                      {isToday && <span className="ml-1 text-3xs font-extrabold uppercase bg-blue-100 text-[#1E3A8A] px-1.5 py-0.5 rounded">Today</span>}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-sm text-slate-500">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#1E3A8A] mx-auto mb-3"></div>
                    Loading schedule matrix...
                  </td>
                </tr>
              ) : staffList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-sm text-slate-500">
                    <Calendar className="h-8 w-8 text-slate-300 mx-auto mb-3" />
                    No staff profiles found. Add staff members first.
                  </td>
                </tr>
              ) : (
                staffList.map(staff => {
                  const staffName = staff.full_name || 'Unassigned';
                  const role = staff.role || 'staff';
                  const initials = staffName
                    .split(' ')
                    .map(n => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2);

                  return (
                    <tr key={staff.id} className="hover:bg-slate-50/30 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap border-b border-r border-slate-100 bg-slate-50/10 font-medium">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-semibold text-xs border border-slate-200/50">
                            {initials}
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-slate-900 leading-none">{staffName}</div>
                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-3xs font-semibold uppercase tracking-wider mt-1.5 border ${
                              role === 'doctor' ? 'bg-blue-50 text-blue-700 border-blue-150' : 'bg-teal-50 text-teal-700 border-teal-150'
                            }`}>
                              {role}
                            </span>
                          </div>
                        </div>
                      </td>

                      {DAYS.map(day => {
                        const dayShifts = shiftsByStaffAndDay[staff.id]?.[day] || [];
                        const isToday = day === todayDayName;

                        return (
                          <td 
                            key={day} 
                            className={`px-2 py-3 border-b border-r last:border-r-0 border-slate-100 align-middle ${
                              isToday ? 'bg-blue-50/10' : 'bg-white'
                            }`}
                          >
                            {dayShifts.length > 0 ? (
                              <div className="flex flex-col gap-1.5">
                                {dayShifts.map(shift => {
                                  let colorClass = '';
                                  if (shift.shift_type.toLowerCase() === 'morning') {
                                    colorClass = 'bg-[#EFF6FF] text-[#1E40AF] border-[#DBEAFE]';
                                  } else if (shift.shift_type.toLowerCase() === 'evening') {
                                    colorClass = 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';
                                  } else {
                                    colorClass = 'bg-[#EEF2FF] text-[#3730A3] border-[#E0E7FF]';
                                  }

                                  return (
                                    <div
                                      key={shift.id}
                                      onClick={() => {
                                        setEditItem(shift);
                                        resetEdit({
                                          staff_id: shift.staff_id,
                                          shift_day: shift.shift_day,
                                          start_time: shift.start_time.slice(0, 5),
                                          end_time: shift.end_time.slice(0, 5),
                                          shift_type: shift.shift_type
                                        });
                                      }}
                                      className={`group relative cursor-pointer px-2 py-1.5 rounded-lg border text-2xs font-bold transition-all duration-150 ${colorClass} hover:scale-[1.02] flex flex-col justify-between`}
                                    >
                                      <div className="flex justify-between items-center gap-1">
                                        <span className="capitalize">{shift.shift_type}</span>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleDelete(shift.id);
                                          }}
                                          className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-black/5 text-current shrink-0"
                                          title="Delete Shift"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      </div>
                                      <div className="text-3xs font-normal opacity-85 mt-0.5">
                                        {shift.start_time.slice(0, 5)} - {shift.end_time.slice(0, 5)}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="group h-full min-h-[38px] flex items-center justify-center border border-dashed border-transparent hover:border-slate-200 hover:bg-slate-50/50 rounded-lg transition-all duration-150">
                                <span className="text-slate-300 group-hover:hidden">—</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    reset();
                                    setValue('staff_id', staff.id);
                                    setValue('shift_day', day);
                                    setIsAddOpen(true);
                                  }}
                                  className="hidden group-hover:flex items-center gap-1 text-slate-500 hover:text-[#1E3A8A] text-3xs font-bold transition-all"
                                >
                                  <Plus className="h-3 w-3" /> Schedule
                                </button>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add Duty Shift">
        <form onSubmit={handleSubmit(onAddSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700">Staff Member</label>
            <select 
              {...register('staff_id', { required: true })} 
              className="mt-1 block w-full rounded-lg border border-slate-200 py-2.5 px-3 bg-white text-slate-900 shadow-sm focus:border-slate-400 focus:ring-1 focus:ring-slate-400 sm:text-sm transition-colors"
            >
              <option value="">Select Doctor / Nurse</option>
              {staffList.map(s => (
                <option key={s.id} value={s.id}>{s.full_name} ({s.role})</option>
              ))}
            </select>
            {errors.staff_id && <p className="mt-1 text-xs text-red-600">Staff is required.</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Weekly Day Selection</label>
            <input type="hidden" {...register('shift_day', { required: true })} />
            <div className="flex flex-wrap gap-2">
              {DAYS.map(day => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setValue('shift_day', day)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-all duration-150 ${
                    selectedDay === day
                      ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-sm shadow-[#1E3A8A]/10'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
            {errors.shift_day && <p className="mt-1 text-xs text-red-600">Shift day is required.</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700">Start Time</label>
              <input 
                type="time" 
                {...register('start_time', { required: true })} 
                className="mt-1 block w-full rounded-lg border border-slate-200 py-2.5 px-3 bg-white text-slate-900 shadow-sm focus:border-slate-400 focus:ring-1 focus:ring-slate-400 sm:text-sm transition-colors" 
              />
              {errors.start_time && <p className="mt-1 text-xs text-red-600">Start time is required.</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700">End Time</label>
              <input 
                type="time" 
                {...register('end_time', { required: true })} 
                className="mt-1 block w-full rounded-lg border border-slate-200 py-2.5 px-3 bg-white text-slate-900 shadow-sm focus:border-slate-400 focus:ring-1 focus:ring-slate-400 sm:text-sm transition-colors" 
              />
              {errors.end_time && <p className="mt-1 text-xs text-red-600">End time is required.</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">Shift Type</label>
            <select
              {...register('shift_type', { required: true })}
              className="mt-1 block w-full rounded-lg border border-slate-200 py-2.5 px-3 bg-white text-slate-900 shadow-sm focus:border-slate-400 focus:ring-1 focus:ring-slate-400 sm:text-sm transition-colors"
            >
              <option value="">Select Shift Type</option>
              <option value="morning">Morning</option>
              <option value="evening">Evening</option>
              <option value="night">Night</option>
            </select>
            {errors.shift_type && <p className="mt-1 text-xs text-red-600">Shift type is required.</p>}
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting} 
            className="w-full mt-2 bg-[#1E3A8A] text-white py-2.5 rounded-lg hover:bg-[#1E3A8A]/90 transition-colors font-semibold shadow-sm disabled:opacity-50"
          >
            {isSubmitting ? 'Saving Shift...' : 'Save Shift'}
          </button>
        </form>
      </Modal>

      {/* Edit Shift Modal */}
      <Modal isOpen={!!editItem} onClose={() => setEditItem(null)} title="Edit Duty Shift">
        <form onSubmit={handleSubmitEdit(onEditSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700">Staff Member</label>
            <select 
              {...registerEdit('staff_id', { required: true })} 
              className="mt-1 block w-full rounded-lg border border-slate-200 py-2.5 px-3 bg-white text-slate-900 shadow-sm focus:border-slate-400 focus:ring-1 focus:ring-slate-400 sm:text-sm transition-colors"
            >
              {staffList.map(s => (
                <option key={s.id} value={s.id}>{s.full_name}</option>
              ))}
            </select>
            {errorsEdit.staff_id && <p className="mt-1 text-xs text-red-600">Staff is required.</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Weekly Day Selection</label>
            <input type="hidden" {...registerEdit('shift_day', { required: true })} />
            <div className="flex flex-wrap gap-2">
              {DAYS.map(day => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setValueEdit('shift_day', day)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-all duration-150 ${
                    selectedDayEdit === day
                      ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-sm shadow-[#1E3A8A]/10'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
            {errorsEdit.shift_day && <p className="mt-1 text-xs text-red-600">Shift day is required.</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700">Start Time</label>
              <input 
                type="time" 
                {...registerEdit('start_time', { required: true })} 
                className="mt-1 block w-full rounded-lg border border-slate-200 py-2.5 px-3 bg-white text-slate-900 shadow-sm focus:border-slate-400 focus:ring-1 focus:ring-slate-400 sm:text-sm transition-colors" 
              />
              {errorsEdit.start_time && <p className="mt-1 text-xs text-red-600">Start time is required.</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700">End Time</label>
              <input 
                type="time" 
                {...registerEdit('end_time', { required: true })} 
                className="mt-1 block w-full rounded-lg border border-slate-200 py-2.5 px-3 bg-white text-slate-900 shadow-sm focus:border-slate-400 focus:ring-1 focus:ring-slate-400 sm:text-sm transition-colors" 
              />
              {errorsEdit.end_time && <p className="mt-1 text-xs text-red-600">End time is required.</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">Shift Type</label>
            <select
              {...registerEdit('shift_type', { required: true })}
              className="mt-1 block w-full rounded-lg border border-slate-200 py-2.5 px-3 bg-white text-slate-900 shadow-sm focus:border-slate-400 focus:ring-1 focus:ring-slate-400 sm:text-sm transition-colors"
            >
              <option value="morning">Morning</option>
              <option value="evening">Evening</option>
              <option value="night">Night</option>
            </select>
            {errorsEdit.shift_type && <p className="mt-1 text-xs text-red-600">Shift type is required.</p>}
          </div>

          <button 
            type="submit" 
            disabled={editForm.formState.isSubmitting} 
            className="w-full mt-2 bg-[#1E3A8A] text-white py-2.5 rounded-lg hover:bg-[#1E3A8A]/90 transition-colors font-semibold shadow-sm disabled:opacity-50"
          >
            {editForm.formState.isSubmitting ? 'Saving Changes...' : 'Save Changes'}
          </button>
        </form>
      </Modal>
    </div>
  );
};
