import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Modal } from '../components/ui/Modal';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Plus, Pencil, Trash2 } from 'lucide-react';

export const Beds = () => {
  const [beds, setBeds] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();
  const editForm = useForm();

  useEffect(() => {
    fetchBeds();
  }, []);

  const fetchBeds = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase.from('beds').select('*').order('ward_name').order('bed_number');
      if (error) throw error;
      setBeds(data);
    } catch (error) {
      toast.error('Failed to load beds');
    } finally {
      setIsLoading(false);
    }
  };

  const onAddSubmit = async (data) => {
    try {
      const { error } = await supabase.from('beds').insert([{
        bed_number: data.bed_number,
        ward_name: data.ward_name,
        is_occupied: false
      }]);
      if (error) throw error;
      toast.success('Bed added successfully');
      setIsAddOpen(false);
      reset();
      fetchBeds();
    } catch (error) {
      toast.error(error.message || 'Failed to add bed');
    }
  };

  const onEditSubmit = async (data) => {
    try {
      const { error } = await supabase.from('beds').update({
        bed_number: data.bed_number,
        ward_name: data.ward_name,
        is_occupied: data.is_occupied
      }).eq('id', editItem.id);
      if (error) throw error;
      toast.success('Bed updated successfully');
      setEditItem(null);
      fetchBeds();
    } catch (error) {
      toast.error('Failed to update bed');
    }
  };

  const handleDelete = async (bed) => {
    if (bed.is_occupied) {
      toast.error('Cannot delete an occupied bed.');
      return;
    }
    if (!window.confirm(`Delete bed ${bed.bed_number}?`)) return;
    try {
      const { error } = await supabase.from('beds').delete().eq('id', bed.id);
      if (error) throw error;
      toast.success('Bed deleted successfully');
      fetchBeds();
    } catch (error) {
      toast.error('Failed to delete bed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold leading-7 text-gray-900">Beds Management</h2>
        </div>
        <button onClick={() => setIsAddOpen(true)} className="mt-4 sm:mt-0 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-500">
          <Plus className="h-4 w-4" /> Add Bed
        </button>
      </div>

      <div className="bg-white shadow-sm ring-1 ring-gray-900/5 sm:rounded-xl overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bed Number</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ward Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {isLoading ? (
              <tr><td colSpan="4" className="px-6 py-4 text-center text-sm text-gray-500">Loading...</td></tr>
            ) : beds.map((bed) => (
              <tr key={bed.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{bed.bed_number}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{bed.ward_name}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                    bed.is_occupied ? 'bg-red-50 text-red-700 ring-red-600/20' : 'bg-green-50 text-green-700 ring-green-600/20'
                  }`}>
                    {bed.is_occupied ? 'Occupied' : 'Available'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button onClick={() => {
                    setEditItem(bed);
                    editForm.reset({
                      bed_number: bed.bed_number,
                      ward_name: bed.ward_name,
                      is_occupied: bed.is_occupied
                    });
                  }} className="text-primary-600 hover:text-primary-900 mr-3"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => handleDelete(bed)} className="text-red-600 hover:text-red-900"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add Bed">
        <form onSubmit={handleSubmit(onAddSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">Bed Number</label>
            <input type="text" {...register('bed_number', { required: true })} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3" />
          </div>
          <div>
            <label className="block text-sm font-medium">Ward Name</label>
            <input type="text" {...register('ward_name', { required: true })} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3" />
          </div>
          <button type="submit" disabled={isSubmitting} className="w-full bg-primary-600 text-white py-2 rounded-md">Save</button>
        </form>
      </Modal>

      <Modal isOpen={!!editItem} onClose={() => setEditItem(null)} title="Edit Bed">
        <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">Bed Number</label>
            <input type="text" {...editForm.register('bed_number', { required: true })} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3" />
          </div>
          <div>
            <label className="block text-sm font-medium">Ward Name</label>
            <input type="text" {...editForm.register('ward_name', { required: true })} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3" />
          </div>
          <div className="flex items-center">
            <input type="checkbox" {...editForm.register('is_occupied')} className="h-4 w-4 text-primary-600" />
            <span className="ml-2 text-sm">Occupied</span>
          </div>
          <button type="submit" disabled={editForm.formState.isSubmitting} className="w-full bg-primary-600 text-white py-2 rounded-md">Save Changes</button>
        </form>
      </Modal>
    </div>
  );
};
