import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Modal } from '../components/ui/Modal';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { format } from 'date-fns';

export const Patients = () => {
  const [patients, setPatients] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [subscriptionModal, setSubscriptionModal] = useState(null);

  const subForm = useForm();

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      setIsLoading(true);
      // Fetch patients and their latest active subscription
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id, full_name, email, phone,
          subscriptions(id, end_date, payment_status, amount)
        `)
        .eq('role', 'patient');

      if (error) throw error;
      
      const formatted = data.map(p => ({
        ...p,
        latest_sub: p.subscriptions?.sort((a,b) => new Date(b.end_date) - new Date(a.end_date))[0]
      }));
      
      setPatients(formatted);
    } catch (error) {
      toast.error('Failed to load patients');
    } finally {
      setIsLoading(false);
    }
  };

  const onSubSubmit = async (data) => {
    try {
      const payload = {
        patient_id: subscriptionModal.id,
        end_date: data.end_date,
        amount: parseFloat(data.amount),
        payment_status: data.payment_status,
        payment_method: data.payment_method,
        transaction_id: data.transaction_id || null
      };

      let error;
      if (subscriptionModal.latest_sub) {
        const res = await supabase.from('subscriptions').update(payload).eq('id', subscriptionModal.latest_sub.id);
        error = res.error;
      } else {
        const res = await supabase.from('subscriptions').insert([payload]);
        error = res.error;
      }

      if (error) throw error;
      toast.success('Subscription saved successfully');
      setSubscriptionModal(null);
      fetchPatients();
    } catch (error) {
      toast.error('Failed to save subscription');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold leading-7 text-gray-900">Patients & Subscriptions</h2>
      </div>

      <div className="bg-white shadow-sm ring-1 ring-gray-900/5 sm:rounded-xl overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Patient Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sub End Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sub Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {isLoading ? (
              <tr><td colSpan="5" className="px-6 py-4 text-center text-sm text-gray-500">Loading...</td></tr>
            ) : patients.map((patient) => (
              <tr key={patient.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{patient.full_name}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {patient.email}<br/><span className="text-xs">{patient.phone}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {patient.latest_sub?.end_date ? format(new Date(patient.latest_sub.end_date), 'MMM d, yyyy') : 'No Subscription'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {patient.latest_sub ? (
                    <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                      patient.latest_sub.payment_status === 'paid' ? 'bg-green-50 text-green-700 ring-green-600/20' : 'bg-red-50 text-red-700 ring-red-600/20'
                    }`}>
                      {patient.latest_sub.payment_status.toUpperCase()} (${patient.latest_sub.amount})
                    </span>
                  ) : '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => {
                      setSubscriptionModal(patient);
                      subForm.reset({
                        end_date: patient.latest_sub?.end_date?.split('T')[0] || '',
                        amount: patient.latest_sub?.amount || '',
                        payment_status: patient.latest_sub?.payment_status || 'pending',
                        payment_method: 'card',
                        transaction_id: ''
                      });
                    }}
                    className="text-primary-600 hover:text-primary-900"
                  >
                    Manage Sub
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={!!subscriptionModal} onClose={() => setSubscriptionModal(null)} title={`Subscription: ${subscriptionModal?.full_name}`}>
        <form onSubmit={subForm.handleSubmit(onSubSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">End Date</label>
            <input type="date" {...subForm.register('end_date', { required: true })} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3 shadow-sm sm:text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Amount ($)</label>
            <input type="number" step="0.01" {...subForm.register('amount', { required: true })} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3 shadow-sm sm:text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium">Payment Status</label>
            <select {...subForm.register('payment_status')} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3 shadow-sm sm:text-sm">
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Payment Method</label>
            <select {...subForm.register('payment_method')} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3 shadow-sm sm:text-sm">
              <option value="card">Card</option>
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Transaction ID (Optional)</label>
            <input type="text" {...subForm.register('transaction_id')} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3 shadow-sm sm:text-sm" />
          </div>
          <button type="submit" disabled={subForm.formState.isSubmitting} className="w-full bg-primary-600 text-white py-2 rounded-md hover:bg-primary-700">Save Subscription</button>
        </form>
      </Modal>
    </div>
  );
};
