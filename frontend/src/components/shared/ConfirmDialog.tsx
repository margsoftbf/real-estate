import React from 'react';
import Button from '@/components/ui/Button/Button';
import Dialog from './Dialog';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: 'primary' | 'outline' | 'white' | 'gray' | 'secondary';
}

const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmVariant = 'primary',
}: ConfirmDialogProps) => {
  if (!isOpen) return null;

  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  return (
    <Dialog title={title} onClose={onClose}>
      <div className="p-6">
        <p className="text-gray-700 leading-relaxed break-words">{message}</p>
      </div>

      <div className="flex gap-3 p-6 border-t bg-gray-50 rounded-b-lg">
        <Button
          variant="outline"
          size="md"
          onClick={onClose}
          className="flex-1"
        >
          {cancelText}
        </Button>
        <Button
          variant={confirmVariant}
          size="md"
          onClick={handleConfirm}
          className={`flex-1 ${
            confirmText === 'Delete'
              ? 'bg-red-600 hover:bg-red-700 border-red-600 hover:border-red-700 text-white'
              : ''
          }`}
        >
          {confirmText}
        </Button>
      </div>
    </Dialog>
  );
};

export default ConfirmDialog;
