import React from 'react';

interface AuthMessageProps {
  successMessage: string | null;
  errorMessage?: string;
  isError: boolean;
}

const AuthMessage = ({
  successMessage,
  isError,
  errorMessage,
}: AuthMessageProps) => {
  return (
    <>
      {successMessage && (
        <div
          role="status"
          className="mt-4 p-3 bg-green-50 border border-green-200 rounded-md"
        >
          <p className="text-sm text-green-700">{successMessage}</p>
        </div>
      )}

      {isError && (
        <div
          role="alert"
          className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md"
        >
          <p className="text-sm text-red-700">
            {errorMessage || 'Something went wrong. Please try again.'}
          </p>
        </div>
      )}
    </>
  );
};

export default AuthMessage;
