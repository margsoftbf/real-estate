import React, { useId } from 'react';

interface EditableTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  fieldName: string;
  label: string;
  placeholder: string;
  required?: boolean;
  error?: string;
  ref?: React.Ref<HTMLTextAreaElement>;
}

const EditableTextarea = ({
  fieldName,
  label,
  placeholder,
  required = false,
  error,
  ref,
  ...textareaProps
}: EditableTextareaProps) => {
  const textareaId = useId();
  const errorId = `${textareaId}-error`;

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={textareaId}
        className="block text-body-sm-medium text-primary-black"
      >
        {label}
      </label>
      <textarea
        {...textareaProps}
        ref={ref}
        id={textareaId}
        name={fieldName}
        placeholder={placeholder}
        required={required}
        data-error={!!error}
        {...(error && {
          'aria-invalid': true,
          'aria-describedby': errorId,
        })}
        className={`mt-1 block w-full px-4 py-3 border bg-white font-medium rounded-md placeholder-primary-black/50 focus:ring-1 focus:outline-none text-body-md focus:bg-purple-50 valid:bg-white ${
          error
            ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
            : 'border-purple-300 focus:ring-primary-violet focus:border-primary-violet'
        }`}
      />
      {error && (
        <span
          id={errorId}
          className="text-xs text-body-sm-medium text-red-600 mt-1"
        >
          {error}
        </span>
      )}
    </div>
  );
};

export default EditableTextarea;
