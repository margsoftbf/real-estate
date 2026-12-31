import EditableInput from '@/components/common/EditableInput';
import EditableTextarea from '@/components/common/EditableTextarea';
import Button from '@/components/ui/Button/Button';
import { ButtonLoading } from '@/components/ui/Loading';
import { useAskOwner } from '@/hooks/inquiries/useAskOwner';
import { PropertyPublicDto } from '@/types/properties';

interface InquiryFormProps {
  property: PropertyPublicDto;
}

const InquiryForm = ({ property }: InquiryFormProps) => {
  const {
    register,
    errors,
    submit,
    isUserLoading,
    isOwner,
    isPending,
    isSent,
    error,
  } = useAskOwner(property);

  if (isOwner) {
    return null;
  }

  const renderContent = () => {
    if (isSent) {
      return (
        <p role="status" className="text-sm text-green-800">
          Message sent. The owner will reply by email.
        </p>
      );
    }

    if (isUserLoading) {
      return <ButtonLoading />;
    }

    return (
      <form onSubmit={submit} noValidate className="space-y-3">
        <EditableInput
          fieldName="senderName"
          label="Name"
          placeholder="Your full name"
          type="text"
          autoComplete="name"
          required
          error={errors.senderName?.message}
          {...register('senderName')}
        />
        <EditableInput
          fieldName="senderEmail"
          label="Email"
          placeholder="hi@example.com"
          type="email"
          autoComplete="email"
          required
          error={errors.senderEmail?.message}
          {...register('senderEmail')}
        />
        <EditableTextarea
          fieldName="message"
          label="Message"
          placeholder="What would you like to know?"
          rows={3}
          required
          error={errors.message?.message}
          {...register('message')}
        />

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          variant="white"
          className="w-full"
          disabled={isPending}
        >
          {isPending ? 'Sending...' : 'Send message'}
        </Button>
      </form>
    );
  };

  return (
    <section
      aria-labelledby="ask-the-owner"
      className="mb-6 bg-purple-50 border-2 border-purple-300 rounded-lg px-5 py-4"
    >
      <h2
        id="ask-the-owner"
        className="text-body-md font-semibold text-primary-black mb-1"
      >
        Ask the owner
      </h2>
      <p className="text-sm text-gray-600 mb-4">
        Just a question, not an application.
      </p>
      {renderContent()}
    </section>
  );
};

export default InquiryForm;
