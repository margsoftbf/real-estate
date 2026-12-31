import EditableInput from '@/components/common/EditableInput';
import EditableTextarea from '@/components/common/EditableTextarea';
import Button from '@/components/ui/Button/Button';
import { ButtonLoading } from '@/components/ui/Loading';
import { useApplyForProperty } from '@/hooks/applications/useApplyForProperty';
import { PropertyPublicDto } from '@/types/properties';

interface ApplicationFormProps {
  property: PropertyPublicDto;
}

const ApplicationForm = ({ property }: ApplicationFormProps) => {
  const {
    register,
    errors,
    submit,
    isUserLoading,
    isOwner,
    isSignedIn,
    isPending,
    isSent,
    error,
  } = useApplyForProperty(property);

  if (isOwner) {
    return null;
  }

  const renderContent = () => {
    if (isSent) {
      return (
        <p role="status" className="text-sm text-green-800">
          Application sent. The owner will contact you by email or phone.
        </p>
      );
    }

    if (isUserLoading) {
      return <ButtonLoading />;
    }

    return (
      <form onSubmit={submit} noValidate className="space-y-3">
        {!isSignedIn && (
          <>
            <EditableInput
              fieldName="applicantName"
              label="Name"
              placeholder="Your full name"
              type="text"
              required
              error={errors.applicantName?.message}
              {...register('applicantName')}
            />
            <EditableInput
              fieldName="applicantEmail"
              label="Email"
              placeholder="hi@example.com"
              type="email"
              required
              error={errors.applicantEmail?.message}
              {...register('applicantEmail')}
            />
            <EditableInput
              fieldName="applicantPhone"
              label="Phone (optional)"
              placeholder="Your phone number"
              type="tel"
              error={errors.applicantPhone?.message}
              {...register('applicantPhone')}
            />
          </>
        )}

        <EditableInput
          fieldName="preferredMoveInDate"
          label="Preferred move-in date (optional)"
          placeholder=""
          type="date"
          {...register('preferredMoveInDate')}
        />

        <EditableTextarea
          fieldName="message"
          label="Message (optional)"
          placeholder=""
          rows={3}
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
          variant="secondary"
          className="w-full"
          disabled={isPending}
        >
          {isPending ? 'Sending...' : 'Send application'}
        </Button>
      </form>
    );
  };

  return (
    <section className="mb-6 bg-white border-2 border-purple-300 rounded-lg px-5 py-4">
      <h2 className="text-body-md font-semibold text-primary-black mb-4">
        Apply for this property
      </h2>
      {renderContent()}
    </section>
  );
};

export default ApplicationForm;
