import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Modal } from '../components/ui/Modal';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { Trash2, Upload, FileText, Pill } from 'lucide-react';
import { format } from 'date-fns';
import { clsx } from 'clsx';

export const MedicalRecords = () => {
  const [activeTab, setActiveTab] = useState('prescriptions');
  const [prescriptions, setPrescriptions] = useState([]);
  const [labReports, setLabReports] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [presData, labData, patData, docData] = await Promise.all([
        supabase.from('prescriptions').select(`*, patient:profiles!patient_id(full_name), doctor:profiles!doctor_id(full_name)`).order('prescribed_date', { ascending: false }),
        supabase.from('lab_reports').select(`*, patient:profiles!patient_id(full_name), doctor:profiles!ordered_by(full_name)`).order('report_date', { ascending: false }),
        supabase.from('profiles').select('id, full_name').eq('role', 'patient'),
        supabase.from('profiles').select('id, full_name').eq('role', 'doctor')
      ]);

      setPrescriptions(presData.data || []);
      setLabReports(labData.data || []);
      setPatients(patData.data || []);
      setDoctors(docData.data || []);
    } catch (error) {
      toast.error('Failed to load medical records');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadReport = async (data) => {
    try {
      const { error } = await supabase.from('lab_reports').insert([{
        patient_id: data.patient_id,
        ordered_by: data.doctor_id,
        report_name: data.report_name,
        file_url: data.file_url,
        result_summary: data.result_summary,
        is_abnormal: data.is_abnormal,
        report_date: new Date().toISOString()
      }]);
      
      if (error) throw error;
      toast.success('Lab report uploaded successfully');
      setIsUploadOpen(false);
      reset();
      fetchData();
    } catch (error) {
      toast.error('Failed to upload lab report');
    }
  };

  const deletePrescription = async (id) => {
    if(!window.confirm('Delete this prescription?')) return;
    const { error } = await supabase.from('prescriptions').delete().eq('id', id);
    if (error) toast.error('Failed to delete');
    else { toast.success('Deleted'); fetchData(); }
  };

  const deleteLabReport = async (id) => {
    if(!window.confirm('Delete this lab report?')) return;
    const { error } = await supabase.from('lab_reports').delete().eq('id', id);
    if (error) toast.error('Failed to delete');
    else { toast.success('Deleted'); fetchData(); }
  };

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold leading-7 text-gray-900">Medical Records</h2>
        </div>
        {activeTab === 'labs' && (
          <button onClick={() => setIsUploadOpen(true)} className="mt-4 sm:mt-0 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-500">
            <Upload className="h-4 w-4" /> Upload Report
          </button>
        )}
      </div>

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('prescriptions')}
            className={clsx(
              "whitespace-nowrap flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm",
              activeTab === 'prescriptions' ? "border-primary-500 text-primary-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            )}
          >
            <Pill className="h-5 w-5" /> Prescriptions
          </button>
          <button
            onClick={() => setActiveTab('labs')}
            className={clsx(
              "whitespace-nowrap flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm",
              activeTab === 'labs' ? "border-primary-500 text-primary-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            )}
          >
            <FileText className="h-5 w-5" /> Lab Reports
          </button>
        </nav>
      </div>

      <div className="bg-white shadow-sm ring-1 ring-gray-900/5 sm:rounded-xl overflow-hidden">
        {activeTab === 'prescriptions' ? (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Patient</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Doctor</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Medicine</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {isLoading ? <tr><td colSpan="5" className="px-6 py-4 text-center text-sm">Loading...</td></tr> : 
               prescriptions.length === 0 ? <tr><td colSpan="5" className="px-6 py-4 text-center text-sm">No prescriptions</td></tr> :
               prescriptions.map((p) => (
                <tr key={p.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{p.patient?.full_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{p.doctor?.full_name}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    <span className="font-medium text-gray-900">{p.medicine_name}</span><br/>
                    {p.dosage} for {p.duration}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{format(new Date(p.prescribed_date), 'MMM d, yyyy')}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <button onClick={() => deletePrescription(p.id)} className="text-red-600 hover:text-red-900"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Report Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Patient / Doctor</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Summary</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {isLoading ? <tr><td colSpan="5" className="px-6 py-4 text-center text-sm">Loading...</td></tr> : 
               labReports.length === 0 ? <tr><td colSpan="5" className="px-6 py-4 text-center text-sm">No lab reports</td></tr> :
               labReports.map((l) => (
                <tr key={l.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    <a href={l.file_url} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline">{l.report_name}</a>
                    {l.is_abnormal && <span className="ml-2 inline-flex items-center rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/10">Abnormal</span>}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    Pt: {l.patient?.full_name}<br/>Dr: {l.doctor?.full_name}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{l.result_summary}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{format(new Date(l.report_date), 'MMM d, yyyy')}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <button onClick={() => deleteLabReport(l.id)} className="text-red-600 hover:text-red-900"><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} title="Upload Lab Report">
        <form onSubmit={handleSubmit(handleUploadReport)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">Patient</label>
            <select {...register('patient_id', { required: true })} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3">
              <option value="">Select Patient</option>
              {patients.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Ordered By (Doctor)</label>
            <select {...register('doctor_id', { required: true })} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3">
              <option value="">Select Doctor</option>
              {doctors.map(d => <option key={d.id} value={d.id}>{d.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Report Name</label>
            <input type="text" {...register('report_name', { required: true })} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3" />
          </div>
          <div>
            <label className="block text-sm font-medium">File URL</label>
            <input type="url" placeholder="https://" {...register('file_url', { required: true })} className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3" />
          </div>
          <div>
            <label className="block text-sm font-medium">Result Summary</label>
            <textarea {...register('result_summary')} rows="3" className="mt-1 block w-full rounded-md border-gray-300 py-2 border px-3"></textarea>
          </div>
          <div className="flex items-center">
            <input type="checkbox" {...register('is_abnormal')} className="h-4 w-4 text-primary-600" />
            <span className="ml-2 text-sm text-red-600">Mark as Abnormal</span>
          </div>
          <button type="submit" disabled={isSubmitting} className="w-full bg-primary-600 text-white py-2 rounded-md hover:bg-primary-700">Upload Report</button>
        </form>
      </Modal>
    </div>
  );
};
