
import React, { useState, useEffect } from 'react';
import { useToaster } from '../hooks/useToaster';
import { ICONS } from '../constants';

interface ContactVendorModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendorName: string;
  defaultSubject: string;
}

const ContactVendorModal: React.FC<ContactVendorModalProps> = ({ isOpen, onClose, vendorName, defaultSubject }) => {
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState('');
  const { addToast } = useToaster();

  useEffect(() => {
    if (isOpen) {
        setSubject(defaultSubject);
        setMessage('');
    }
  }, [isOpen, defaultSubject]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Mock message sending
    console.log({
        vendor: vendorName,
        subject,
        message,
    });
    addToast(`Your message has been sent to ${vendorName}.`, 'success');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center animate-fade-in" onClick={onClose}>
      <div className="bg-white dark:bg-dark-gray rounded-lg shadow-xl p-8 w-full max-w-lg" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-dark-gray dark:text-white">Contact {vendorName}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">
            {ICONS.x}
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="subject" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Subject
            </label>
            <input
              type="text"
              id="subject"
              value={subject}
              onChange={e => setSubject(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
              required
            />
          </div>
          <div>
            <label htmlFor="message" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Your Message
            </label>
            <textarea
              id="message"
              value={message}
              onChange={e => setMessage(e.target.value)}
              rows={5}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary text-gray-900 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
              placeholder={`Enter your message for ${vendorName}...`}
              required
            ></textarea>
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <button
                type="button"
                onClick={onClose}
                className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-lg hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-gray-200"
            >
                Cancel
            </button>
            <button
              type="submit"
              className="bg-primary hover:bg-primary-hover text-white font-bold py-2 px-4 rounded-lg transition-colors"
            >
              Send Message
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ContactVendorModal;