import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { createClient } from '@supabase/supabase-js';
import { Modal } from '../components/ui/Modal';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-hot-toast';
import { Plus, Pencil, Trash2, ShieldAlert } from 'lucide-react';

const staffSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  full_name: z.string().min(2),
  role: z.enum(['doctor', 'nurse']),
  phone: z.string().optional()
});

const editStaffSchema = z.object({
  full_name: z.string().min(2),
  phone: z.string().optional(),
  is_active: z.boolean().optional()
});

export const Staff = () => {
  const [staff, setStaff] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);
  const [search, setSearch] = useState('');

  const addForm = useForm({ resolver: zodResolver(staffSchema) });
  const editForm = useForm({ resolver: zodResolver(editStaffSchema) });

  useEffect(() => {
    fetchStaff();
  }, []);

  const fetchStaff = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .in('role', ['doctor', 'nurse'])
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStaff(data);
    } catch (error) {
      toast.error('Failed to load staff');
    } finally {
      setIsLoading(false);
    }
  };

  const onAddSubmit = async (data) => {
    try {
      // 1. Create a temporary Supabase client instance to sign up the user without logging out the admin
      const tempSupabase = createClient(
        import.meta.env.VITE_SUPABASE_URL || 'https://swfegwimdhfnkgtgotpc.supabase.co',
        import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3ZmVnd2ltZGhmbmtndGdvdHBjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgzNjk2NTAsImV4cCI6MjA5Mzk0NTY1MH0.EgkmtLd_jhLJU13dauHSn0q8NxXAZdGiUT0Hx7CVzYc',
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false
          }
        }
      );

      // 2. Sign up the user via Auth
      const { data: authData, error: authError } = await tempSupabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            full_name: data.full_name,
            role: data.role,
            phone: data.phone || null
          }
        }
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('User creation failed');

      // 3. Update the profile role and details directly in public.profiles table
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          role: data.role,
          phone: data.phone || null,
          full_name: data.full_name
        })
        .eq('id', authData.user.id);

      if (profileError) throw profileError;

      toast.success('Staff added successfully');
      setIsAddOpen(false);
      addForm.reset();
      fetchStaff();
    } catch (error) {
      toast.error(error.message || 'Failed to add staff');
    }
  };

  const onEditSubmit = async (data) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: data.full_name,
          phone: data.phone || null,
          is_active: data.is_active
        })
        .eq('id', editItem.id);

      if (error) throw error;
      toast.success('Staff updated successfully');
      setEditItem(null);
      fetchStaff();
    } catch (error) {
      toast.error('Failed to update staff');
    }
  };

  const handleDelete = async () => {
    try {
      const { error } = await supabase.rpc('delete_staff_user', {
        user_id: deleteItem.id
      });

      if (error) throw error;
      toast.success('Staff deleted successfully');
      setDeleteItem(null);
      fetchStaff();
    } catch (error) {
      toast.error(error.message || 'Failed to delete staff');
    }
  };

  const filteredStaff = staff.filter(s => 
    s.full_name?.toLowerCase().includes(search.toLowerCase()) || 
    s.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight">
            Staff Management
          </h2>
          <p className="mt-1 text-sm text-gray-500">Manage doctors and nurses.</p>
        </div>
        <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
          <button
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Staff
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <input
            type="text"
            placeholder="Search staff by name or email..."
            className="block w-full max-w-md rounded-lg border-gray-300 py-2 px-3 text-sm focus:border-primary-500 focus:ring-primary-500 border"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr><td colSpan="4" className="px-6 py-4 text-center text-sm text-gray-500">Loading...</td></tr>
              ) : filteredStaff.length === 0 ? (
                <tr><td colSpan="4" className="px-6 py-4 text-center text-sm text-gray-500">No staff found.</td></tr>
              ) : (
                filteredStaff.map((person) => (
                  <tr key={person.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 flex-shrink-0">
                          <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-medium">
                            {person.full_name?.charAt(0).toUpperCase()}
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{person.full_name}</div>
                          <div className="text-sm text-gray-500">{person.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                        person.role === 'doctor' ? 'bg-blue-50 text-blue-700 ring-blue-700/10' : 'bg-purple-50 text-purple-700 ring-purple-700/10'
                      }`}>
                        {person.role.charAt(0).toUpperCase() + person.role.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                        person.is_active ? 'bg-green-50 text-green-700 ring-green-600/20' : 'bg-red-50 text-red-700 ring-red-600/20'
                      }`}>
                        {person.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => {
                          setEditItem(person);
                          editForm.reset({
                            full_name: person.full_name,
                            phone: person.phone || '',
                            is_active: person.is_active
                          });
                        }}
                        className="text-primary-600 hover:text-primary-900 mr-4"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteItem(person)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add New Staff">
        <form onSubmit={addForm.handleSubmit(onAddSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Full Name</label>
            <input {...addForm.register('full_name')} className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-primary-500 sm:text-sm" />
            {addForm.formState.errors.full_name && <p className="mt-1 text-xs text-red-600">{addForm.formState.errors.full_name.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input type="email" autoComplete="new-password" {...addForm.register('email')} className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-primary-500 sm:text-sm" />
            {addForm.formState.errors.email && <p className="mt-1 text-xs text-red-600">{addForm.formState.errors.email.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input type="text" autoComplete="new-password" {...addForm.register('password')} className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-primary-500 sm:text-sm" />
            {addForm.formState.errors.password && <p className="mt-1 text-xs text-red-600">{addForm.formState.errors.password.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Role</label>
            <select {...addForm.register('role')} className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-primary-500 sm:text-sm">
              <option value="doctor">Doctor</option>
              <option value="nurse">Nurse</option>
            </select>
            {addForm.formState.errors.role && <p className="mt-1 text-xs text-red-600">{addForm.formState.errors.role.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phone (Optional)</label>
            <input {...addForm.register('phone')} className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-primary-500 sm:text-sm" />
          </div>
          <div className="mt-5 sm:mt-6 sm:grid sm:grid-flow-row-dense sm:grid-cols-2 sm:gap-3">
            <button type="submit" disabled={addForm.formState.isSubmitting} className="inline-flex w-full justify-center rounded-md bg-primary-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 sm:col-start-2">
              {addForm.formState.isSubmitting ? 'Saving...' : 'Save'}
            </button>
            <button type="button" onClick={() => setIsAddOpen(false)} className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:col-start-1 sm:mt-0">
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editItem} onClose={() => setEditItem(null)} title="Edit Staff">
        <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Full Name</label>
            <input {...editForm.register('full_name')} className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-primary-500 sm:text-sm" />
            {editForm.formState.errors.full_name && <p className="mt-1 text-xs text-red-600">{editForm.formState.errors.full_name.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phone (Optional)</label>
            <input {...editForm.register('phone')} className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-primary-500 sm:text-sm" />
          </div>
          <div className="flex items-center">
            <input type="checkbox" {...editForm.register('is_active')} id="is_active" className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-600" />
            <label htmlFor="is_active" className="ml-2 block text-sm text-gray-900">Active Account</label>
          </div>
          <div className="mt-5 sm:mt-6 sm:grid sm:grid-flow-row-dense sm:grid-cols-2 sm:gap-3">
            <button type="submit" disabled={editForm.formState.isSubmitting} className="inline-flex w-full justify-center rounded-md bg-primary-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-500 sm:col-start-2">
              {editForm.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
            <button type="button" onClick={() => setEditItem(null)} className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:col-start-1 sm:mt-0">
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={!!deleteItem} onClose={() => setDeleteItem(null)} title="Delete Staff">
        <div className="sm:flex sm:items-start">
          <div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
            <ShieldAlert className="h-6 w-6 text-red-600" aria-hidden="true" />
          </div>
          <div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
            <p className="text-sm text-gray-500">
              Are you sure you want to delete <span className="font-semibold text-gray-900">{deleteItem?.full_name}</span>? This action cannot be undone and will permanently remove the user.
            </p>
          </div>
        </div>
        <div className="mt-5 sm:mt-6 sm:flex sm:flex-row-reverse">
          <button type="button" onClick={handleDelete} className="inline-flex w-full justify-center rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-500 sm:ml-3 sm:w-auto">
            Delete
          </button>
          <button type="button" onClick={() => setDeleteItem(null)} className="mt-3 inline-flex w-full justify-center rounded-md bg-white px-3 py-2 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:mt-0 sm:w-auto">
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
};
